<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class SavedSearch extends Model
{
    public const FREQUENCIES = ['daily', 'weekly'];

    protected $fillable = [
        'user_id',
        'label',
        'q',
        'job_type',
        'location',
        'category',
        'frequency',
        'is_active',
        'last_alerted_at',
        'unsubscribe_token',
    ];

    protected $hidden = ['unsubscribe_token'];

    protected $appends = ['criteria_summary'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'last_alerted_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $search) {
            if (empty($search->unsubscribe_token)) {
                $search->unsubscribe_token = Str::random(48);
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function getCriteriaSummaryAttribute(): string
    {
        $parts = [];
        if (filled($this->q)) {
            $parts[] = '« '.$this->q.' »';
        }
        if (filled($this->job_type)) {
            $parts[] = $this->job_type;
        }
        if (filled($this->location)) {
            $parts[] = $this->location;
        }
        if (filled($this->category)) {
            $parts[] = $this->category;
        }

        return $parts ? implode(' · ', $parts) : 'Toutes les offres';
    }
}
