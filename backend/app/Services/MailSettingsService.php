<?php

namespace App\Services;

use App\Models\SiteSetting;
use Illuminate\Support\Facades\Crypt;
use Throwable;

class MailSettingsService
{
    public const PROVIDERS = ['custom', 'gmail', 'brevo', 'mailgun', 'log'];

    public const PRESETS = [
        'gmail' => ['label' => 'Gmail / Google Workspace', 'host' => 'smtp.gmail.com', 'port' => 587, 'encryption' => 'tls'],
        'brevo' => ['label' => 'Brevo (ex-Sendinblue)', 'host' => 'smtp-relay.brevo.com', 'port' => 587, 'encryption' => 'tls'],
        'mailgun' => ['label' => 'Mailgun', 'host' => 'smtp.mailgun.org', 'port' => 587, 'encryption' => 'tls'],
    ];

    private const KEYS = [
        'mail_provider',
        'mail_host',
        'mail_port',
        'mail_username',
        'mail_password',
        'mail_encryption',
        'mail_from_address',
        'mail_from_name',
    ];

    public function getForAdmin(): array
    {
        $map = $this->rawMap();
        $siteName = $this->value($map, 'site_name') ?: 'Kekeli Emploi';
        $provider = $this->value($map, 'mail_provider') ?: 'log';
        $preset = self::PRESETS[$provider] ?? null;

        return [
            'provider' => $provider,
            'host' => $this->value($map, 'mail_host') ?: ($preset['host'] ?? ''),
            'port' => (int) ($this->value($map, 'mail_port') ?: ($preset['port'] ?? 587)),
            'username' => $this->value($map, 'mail_username') ?: '',
            'password' => '',
            'password_set' => filled($this->value($map, 'mail_password')),
            'encryption' => $this->value($map, 'mail_encryption') ?: ($preset['encryption'] ?? 'tls'),
            'from_address' => $this->value($map, 'mail_from_address') ?: (string) config('mail.from.address', 'hello@example.com'),
            'from_name' => $this->value($map, 'mail_from_name') ?: $siteName,
            'presets' => self::PRESETS,
            'providers' => self::PROVIDERS,
        ];
    }

    public function save(array $data): void
    {
        $current = $this->rawMap();

        foreach (['mail_provider', 'mail_host', 'mail_username', 'mail_encryption', 'mail_from_address', 'mail_from_name'] as $key) {
            if (array_key_exists($key, $data)) {
                SiteSetting::updateOrCreate(
                    ['key' => $key],
                    ['value' => $data[$key] !== null && trim((string) $data[$key]) !== '' ? trim((string) $data[$key]) : null]
                );
            }
        }

        if (array_key_exists('mail_port', $data)) {
            SiteSetting::updateOrCreate(
                ['key' => 'mail_port'],
                ['value' => $data['mail_port'] !== null ? (string) (int) $data['mail_port'] : null]
            );
        }

        if (! empty($data['clear_password'])) {
            SiteSetting::updateOrCreate(['key' => 'mail_password'], ['value' => null]);
        } elseif (! empty($data['password'])) {
            SiteSetting::updateOrCreate(
                ['key' => 'mail_password'],
                ['value' => Crypt::encryptString($data['password'])]
            );
        } elseif (array_key_exists('mail_password', $current) && $current['mail_password'] === null) {
            SiteSetting::updateOrCreate(['key' => 'mail_password'], ['value' => null]);
        }
    }

    public function apply(): void
    {
        try {
            $map = $this->rawMap();
        } catch (Throwable) {
            return;
        }

        $provider = $this->value($map, 'mail_provider') ?: 'log';

        if ($provider === 'log' || ! in_array($provider, self::PROVIDERS, true)) {
            config(['mail.default' => 'log']);

            return;
        }

        $preset = self::PRESETS[$provider] ?? null;
        $host = $this->value($map, 'mail_host') ?: ($preset['host'] ?? null);
        $port = (int) ($this->value($map, 'mail_port') ?: ($preset['port'] ?? 587));
        $encryption = $this->value($map, 'mail_encryption') ?: ($preset['encryption'] ?? 'tls');
        $username = $this->value($map, 'mail_username') ?: null;
        $password = $this->decryptPassword($map['mail_password'] ?? null);
        $fromAddress = $this->value($map, 'mail_from_address')
            ?: (string) config('mail.from.address', 'hello@example.com');
        $fromName = $this->value($map, 'mail_from_name')
            ?: ($this->value($map, 'site_name') ?: 'Kekeli Emploi');

        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => $host,
            'mail.mailers.smtp.port' => $port,
            'mail.mailers.smtp.username' => $username,
            'mail.mailers.smtp.password' => $password,
            'mail.mailers.smtp.scheme' => $encryption === 'ssl' ? 'smtps' : 'smtp',
            'mail.from.address' => $fromAddress,
            'mail.from.name' => $fromName,
        ]);
    }

    public function decryptPassword(?string $value): ?string
    {
        if (empty($value)) {
            return null;
        }

        try {
            return Crypt::decryptString($value);
        } catch (Throwable) {
            return null;
        }
    }

    private function rawMap(): array
    {
        return SiteSetting::query()
            ->whereIn('key', array_merge(self::KEYS, ['site_name']))
            ->pluck('value', 'key')
            ->toArray();
    }

    private function value(array $map, string $key): string
    {
        return trim((string) ($map[$key] ?? ''));
    }
}
