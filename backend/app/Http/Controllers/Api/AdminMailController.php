<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\TestMail;
use App\Services\MailSettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Throwable;

class AdminMailController extends Controller
{
    public function __construct(private readonly MailSettingsService $mailSettings)
    {
    }

    public function index(): JsonResponse
    {
        return response()->json([
            'settings' => $this->mailSettings->getForAdmin(),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'provider' => ['required', 'in:'.implode(',', MailSettingsService::PROVIDERS)],
            'host' => ['nullable', 'string', 'max:255'],
            'port' => ['nullable', 'integer', 'min:1', 'max:65535'],
            'username' => ['nullable', 'string', 'max:255'],
            'password' => ['nullable', 'string', 'max:500'],
            'clear_password' => ['nullable', 'boolean'],
            'encryption' => ['nullable', 'in:tls,ssl,none'],
            'from_address' => ['nullable', 'email', 'max:255'],
            'from_name' => ['nullable', 'string', 'max:120'],
        ]);

        if ($validated['provider'] === 'custom' && blank($validated['host'] ?? null)) {
            throw ValidationException::withMessages([
                'host' => ['Indiquez le serveur SMTP de votre fournisseur.'],
            ]);
        }

        if ($validated['provider'] !== 'log' && blank($validated['from_address'] ?? null)) {
            throw ValidationException::withMessages([
                'from_address' => ['Indiquez une adresse d’expédition pour les e-mails.'],
            ]);
        }

        $this->mailSettings->save([
            'mail_provider' => $validated['provider'],
            'mail_host' => $validated['host'] ?? null,
            'mail_port' => $validated['port'] ?? null,
            'mail_username' => $validated['username'] ?? null,
            'mail_password' => $validated['password'] ?? null,
            'mail_encryption' => $validated['encryption'] ?? null,
            'mail_from_address' => $validated['from_address'] ?? null,
            'mail_from_name' => $validated['from_name'] ?? null,
            'password' => $validated['password'] ?? null,
            'clear_password' => $validated['clear_password'] ?? false,
        ]);
        $this->mailSettings->apply();

        return response()->json([
            'settings' => $this->mailSettings->getForAdmin(),
            'message' => 'Configuration e-mail enregistrée.',
        ]);
    }

    public function sendTest(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'to' => ['nullable', 'email', 'max:255'],
        ]);

        $to = $validated['to'] ?? $request->user()->email;

        $this->mailSettings->apply();

        try {
            Mail::to($to)->send(new TestMail());
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Envoi impossible : '.$e->getMessage(),
            ], 422);
        }

        return response()->json([
            'message' => "E-mail de test envoyé à {$to}.",
        ]);
    }
}
