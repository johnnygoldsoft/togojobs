<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobApplication extends Model
{
    public const STATUSES = [
        'to_apply',
        'applied',
        'follow_up',
        'interview',
        'offer',
        'rejected',
        'no_response',
    ];

    public const ACTIVE_STATUSES = ['to_apply', 'applied', 'follow_up', 'interview'];

    protected $fillable = [
        'user_id',
        'job_listing_id',
        'title',
        'company',
        'location',
        'source_name',
        'source_url',
        'status',
        'applied_at',
        'next_follow_up_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'applied_at' => 'datetime',
            'next_follow_up_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function job(): BelongsTo
    {
        return $this->belongsTo(JobListing::class, 'job_listing_id');
    }
}
