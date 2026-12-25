<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Article extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'slug',
        'category_id',
        'category',
        'excerpt',
        'content',
        'cover_image',
        'status',
        'is_published',
        'published_at',
        'author_id',
        'meta_title',
        'meta_description',
        'og_image',
        'views_count',
        'shares_count',
    ];

    protected $appends = ['category_name'];

    public function getCategoryNameAttribute(): string
    {
        return $this->categoryRelation?->name ?? $this->category ?? 'Général';
    }

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
            'published_at' => 'datetime',
            'views_count' => 'integer',
            'shares_count' => 'integer',
        ];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function categoryRelation(): BelongsTo
    {
        return $this->belongsTo(ArticleCategory::class, 'category_id');
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query
            ->where('status', 'published')
            ->where('is_published', true)
            ->where(function (Builder $q) {
                $q->whereNull('published_at')->orWhere('published_at', '<=', now());
            });
    }

    public function categoryName(): string
    {
        return $this->categoryRelation?->name ?? $this->category ?? 'Général';
    }
}
