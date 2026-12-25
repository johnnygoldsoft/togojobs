<?php

namespace App\Models;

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
}
