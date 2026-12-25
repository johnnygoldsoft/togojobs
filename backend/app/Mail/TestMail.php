<?php

namespace App\Mail;

use App\Models\SiteSetting;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class TestMail extends Mailable
{
    public function __construct(public string $siteName = '')
    {
        if ($this->siteName === '') {
            $this->siteName = trim((string) SiteSetting::query()->where('key', 'site_name')->value('value'))
                ?: 'Kekeli Emploi';
        }
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Test de configuration e-mail — '.$this->siteName,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.test-mail',
            with: [
                'siteName' => $this->siteName,
                'sentAt' => now()->format('d/m/Y H:i'),
            ],
        );
    }
}
