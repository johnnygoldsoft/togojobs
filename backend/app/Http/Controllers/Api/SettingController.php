<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    private const ALLOWED_KEYS = [
        'site_name',
        'site_tagline',
        'meta_title',
        'meta_description',
        'og_image',
        'google_analytics_id',
        'meta_pixel_id',
        'twitter_handle',
        'google_site_verification',
        'robots_txt',
        'contact_email',
        'social_facebook',
        'social_linkedin',
        'social_whatsapp',
    ];

    private const PUBLIC_KEYS = [
        'site_name',
        'site_tagline',
        'meta_title',
        'meta_description',
        'og_image',
        'google_analytics_id',
        'meta_pixel_id',
        'twitter_handle',
        'google_site_verification',
        'contact_email',
        'social_facebook',
        'social_linkedin',
        'social_whatsapp',
    ];

    public function publicSettings(): JsonResponse
    {
        $settings = array_intersect_key(SiteSetting::getMap(), array_flip(self::PUBLIC_KEYS));

        return response()->json(['settings' => $settings]);
    }

    public function adminIndex(): JsonResponse
    {
        $settings = array_intersect_key(SiteSetting::getMap(), array_flip(self::ALLOWED_KEYS));

        return response()->json(['settings' => $settings]);
    }

    public function adminUpdate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'site_name' => ['nullable', 'string', 'max:120'],
            'site_tagline' => ['nullable', 'string', 'max:255'],
            'meta_title' => ['nullable', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:500'],
            'og_image' => ['nullable', 'url', 'max:500'],
            'google_analytics_id' => ['nullable', 'string', 'max:50', 'regex:/^(G-[A-Z0-9]+)?$/'],
            'meta_pixel_id' => ['nullable', 'string', 'max:50', 'regex:/^[0-9]*$/'],
            'twitter_handle' => ['nullable', 'string', 'max:100'],
            'google_site_verification' => ['nullable', 'string', 'max:255'],
            'robots_txt' => ['nullable', 'string', 'max:4000'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'social_facebook' => ['nullable', 'url', 'max:500'],
            'social_linkedin' => ['nullable', 'url', 'max:500'],
            'social_whatsapp' => ['nullable', 'string', 'max:255'],
        ]);

        foreach (self::ALLOWED_KEYS as $key) {
            if (! array_key_exists($key, $validated)) {
                continue;
            }
            $value = $validated[$key];
            SiteSetting::updateOrCreate(
                ['key' => $key],
                ['value' => $value !== null ? trim((string) $value) : null]
            );
        }

        return response()->json(['settings' => SiteSetting::getMap()]);
    }
}
