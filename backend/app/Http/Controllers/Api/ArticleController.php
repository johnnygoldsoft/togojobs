<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\AnalyticsEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ArticleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Article::query()
            ->with(['categoryRelation:id,name,slug', 'author:id,name'])
            ->published()
            ->orderByDesc('published_at')
            ->orderByDesc('id');

        if ($category = trim((string) $request->query('category', ''))) {
            $query->where(function ($q) use ($category) {
                $q->whereHas('categoryRelation', fn ($c) => $c->where('slug', $category))
                    ->orWhere('category', $category);
            });
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('excerpt', 'like', "%{$search}%");
            });
        }

        $categories = ArticleCategory::query()
            ->withCount(['articles' => fn ($q) => $q->published()])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return response()->json([
            'articles' => $query->paginate(9),
            'categories' => $categories,
        ]);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $article = Article::query()
            ->with(['categoryRelation:id,name,slug', 'author:id,name'])
            ->published()
            ->where('slug', $slug)
            ->firstOrFail();

        $article->increment('views_count');
        $article->refresh();

        AnalyticsEvent::create([
            'event_type' => 'article_view',
            'path' => $request->path(),
            'subject_type' => 'article',
            'subject_id' => $article->id,
            'visitor_id' => $request->header('X-Visitor-Id') ?: sha1($request->ip() ?? 'anon'),
            'created_at' => now(),
        ]);

        $related = Article::query()
            ->with('categoryRelation:id,name,slug')
            ->published()
            ->where('id', '!=', $article->id)
            ->when($article->category_id, fn ($q) => $q->where('category_id', $article->category_id))
            ->orderByDesc('published_at')
            ->limit(3)
            ->get();

        return response()->json([
            'article' => $article,
            'related' => $related,
        ]);
    }

    public function share(string $slug): JsonResponse
    {
        $article = Article::query()->published()->where('slug', $slug)->firstOrFail();
        $article->increment('shares_count');

        AnalyticsEvent::create([
            'event_type' => 'article_share',
            'path' => "conseils/{$slug}",
            'subject_type' => 'article',
            'subject_id' => $article->id,
            'created_at' => now(),
        ]);

        return response()->json(['shares_count' => $article->fresh()->shares_count]);
    }

    public function adminIndex(): JsonResponse
    {
        return response()->json([
            'articles' => Article::query()
                ->with(['categoryRelation:id,name,slug', 'author:id,name'])
                ->orderByDesc('updated_at')
                ->get(),
            'categories' => ArticleCategory::query()->orderBy('sort_order')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateArticle($request);
        $article = Article::create($this->payload($validated, $request));

        return response()->json([
            'article' => $article->load(['categoryRelation:id,name,slug', 'author:id,name']),
        ], 201);
    }

    public function update(Request $request, Article $article): JsonResponse
    {
        $validated = $this->validateArticle($request, $article);
        $article->update($this->payload($validated, $request, $article));

        return response()->json([
            'article' => $article->fresh(['categoryRelation:id,name,slug', 'author:id,name']),
        ]);
    }

    public function destroy(Article $article): JsonResponse
    {
        $article->delete();

        return response()->json(['message' => 'Article supprimé.']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateArticle(Request $request, ?Article $article = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => [
                'nullable', 'string', 'max:255', 'alpha_dash',
                Rule::unique('articles', 'slug')->ignore($article?->id),
            ],
            'category_id' => ['nullable', 'integer', 'exists:article_categories,id'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'content' => ['required', 'string'],
            'cover_image' => ['nullable', 'url', 'max:500'],
            'status' => ['nullable', 'in:draft,scheduled,published'],
            'published_at' => ['nullable', 'date'],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'og_image' => ['nullable', 'url', 'max:500'],
        ]);
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function payload(array $validated, Request $request, ?Article $article = null): array
    {
        $status = $validated['status'] ?? $article?->status ?? 'published';
        $category = ! empty($validated['category_id'])
            ? ArticleCategory::find($validated['category_id'])
            : null;

        $title = $validated['title'];
        $slug = $validated['slug'] ?? null;
        if (! $slug) {
            $base = Str::slug($title) ?: 'article';
            $slug = $base;
            $suffix = 2;
            while (Article::query()->where('slug', $slug)->when($article, fn ($q) => $q->where('id', '!=', $article->id))->exists()) {
                $slug = "{$base}-{$suffix}";
                $suffix++;
            }
        }

        return [
            'title' => $title,
            'slug' => $slug,
            'category_id' => $category?->id,
            'category' => $category?->name ?? ($article?->category ?? 'Conseils CV'),
            'excerpt' => $validated['excerpt'] ?? Str::limit(strip_tags($validated['content']), 160),
            'content' => $validated['content'],
            'cover_image' => $validated['cover_image'] ?? null,
            'status' => $status,
            'is_published' => $status === 'published',
            'published_at' => $validated['published_at'] ?? ($status === 'published' ? ($article?->published_at ?? now()) : null),
            'meta_title' => $validated['meta_title'] ?? null,
            'meta_description' => $validated['meta_description'] ?? null,
            'og_image' => $validated['og_image'] ?? null,
            'author_id' => $article?->author_id ?? $request->user()?->id,
        ];
    }
}
