<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('user')->after('email'); // user, admin
            $table->string('cv_path')->nullable()->after('role');
            $table->json('cv_keywords')->nullable()->after('cv_path');
            $table->string('preferred_category')->nullable()->after('cv_keywords');
            $table->string('preferred_location')->nullable()->after('preferred_category');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'role',
                'cv_path',
                'cv_keywords',
                'preferred_category',
                'preferred_location',
            ]);
        });
    }
};
