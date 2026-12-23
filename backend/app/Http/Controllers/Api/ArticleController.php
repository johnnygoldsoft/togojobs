<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ArticleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Article::query()
            ->where('is_published', true)
            ->orderByDesc('published_at');

        if ($category = trim((string) $request->query('category', ''))) {
            $query->where('category', $category);
        }

        return response()->json([
            'articles' => $query->paginate(12),
            'categories' => Article::query()
                ->where('is_published', true)
                ->distinct()
                ->orderBy('category')
                ->pluck('category'),
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $article = Article::query()
            ->where('slug', $slug)
            ->where('is_published', true)
            ->firstOrFail();

        return response()->json(['article' => $article]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:100'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'content' => ['required', 'string'],
            'cover_image' => ['nullable', 'url', 'max:500'],
            'is_published' => ['boolean'],
        ]);

        $slug = Str::slug($validated['title']) . '-' . Str::random(5);

        $article = Article::create([
            'title' => $validated['title'],
            'slug' => $slug,
            'category' => $validated['category'],
            'excerpt' => $validated['excerpt'] ?? Str::limit(strip_tags($validated['content']), 160),
            'content' => $validated['content'],
            'cover_image' => $validated['cover_image'] ?? null,
            'is_published' => $validated['is_published'] ?? true,
            'published_at' => now(),
            'author_id' => $request->user()?->id,
        ]);

        return response()->json(['article' => $article], 201);
    }

    public function destroy(Article $article): JsonResponse
    {
        $article->delete();

        return response()->json(['message' => 'Article supprimé.']);
    }
}
