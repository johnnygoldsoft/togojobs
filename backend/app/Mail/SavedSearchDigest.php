<?php

namespace App\Mail;

use App\Models\SavedSearch;
use App\Models\SiteSetting;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Collection;

class SavedSearchDigest extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public SavedSearch $search,
        public Collection $jobs,
        public string $unsubscribeUrl,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Nouvelles offres pour « '.$this->search->label.' »',
        );
    }

    public function content(): Content
    {
        $siteName = trim((string) SiteSetting::query()->where('key', 'site_name')->value('value')) ?: 'Kekeli Emploi';

        return new Content(
            view: 'emails.saved-search-digest',
            with: [
                'siteName' => $siteName,
                'search' => $this->search,
                'jobs' => $this->jobs,
                'unsubscribeUrl' => $this->unsubscribeUrl,
                'frontendUrl' => rtrim((string) (config('app.frontend_url') ?: config('app.url')), '/'),
            ],
        );
    }
}
