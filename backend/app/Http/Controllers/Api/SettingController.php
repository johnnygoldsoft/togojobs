<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    private const ALLOWED_KEYS = [
        'meta_title',
        'meta_description',
        'og_image',
        'google_analytics_id',
        'meta_pixel_id',
    ];

    public function publicSettings(): JsonResponse
    {
        return response()->json(['settings' => SiteSetting::getMap()]);
    }

    public function adminIndex(): JsonResponse
    {
        return response()->json(['settings' => SiteSetting::getMap()]);
    }

    public function adminUpdate(Request $request): JsonResponse
    {
        $data = $request->only(self::ALLOWED_KEYS);

        foreach ($data as $key => $value) {
            SiteSetting::updateOrCreate(
                ['key' => $key],
                ['value' => $value !== null ? trim((string) $value) : null]
            );
        }

        return response()->json(['settings' => SiteSetting::getMap()]);
    }
}
