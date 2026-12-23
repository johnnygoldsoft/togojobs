<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteSetting extends Model
{
    protected $fillable = ['key', 'value'];

    public static function getMap(): array
    {
        return self::query()->pluck('value', 'key')->toArray();
    }
}
