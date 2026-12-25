<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JobListing extends Model
{
    use HasFactory;

    public const VERIFICATION_STATUSES = ['unverified', 'verified', 'suspect'];

    protected $table = 'job_listings';

    protected $fillable = [
        'source_id',
        'external_hash',
        'title',
        'company',
        'location',
        'job_type',
        'category',
        'summary',
        'source_url',
        'published_at',
        'deadline_at',
        'status',
        'verification_status',
        'verified_at',
        'verified_by',
        'last_seen_at',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'deadline_at' => 'datetime',
            'verified_at' => 'datetime',
            'last_seen_at' => 'datetime',
        ];
    }

    public function source(): BelongsTo
    {
        return $this->belongsTo(Source::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(JobReport::class);
    }

    public function scopeMatching(Builder $query, SavedSearch $search): Builder
    {
        return $query
            ->where('status', 'active')
            ->when(
                filled($search->q),
                fn (Builder $q) => $q->where(function (Builder $inner) use ($search) {
                    $term = '%'.$search->q.'%';
                    $inner->where('title', 'like', $term)
                        ->orWhere('company', 'like', $term)
                        ->orWhere('summary', 'like', $term);
                })
            )
            ->when(filled($search->job_type), fn (Builder $q) => $q->where('job_type', $search->job_type))
            ->when(filled($search->location), fn (Builder $q) => $q->where('location', $search->location))
            ->when(filled($search->category), fn (Builder $q) => $q->where('category', $search->category));
    }
}
