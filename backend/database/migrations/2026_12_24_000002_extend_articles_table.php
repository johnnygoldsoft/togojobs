<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('articles', function (Blueprint $table) {
            $table->foreignId('category_id')->nullable()->after('slug')->constrained('article_categories')->nullOnDelete();
            $table->string('status')->default('published')->after('cover_image');
            $table->string('meta_title')->nullable()->after('status');
            $table->string('meta_description', 500)->nullable()->after('meta_title');
            $table->string('og_image')->nullable()->after('meta_description');
            $table->unsignedInteger('views_count')->default(0)->after('og_image');
            $table->unsignedInteger('shares_count')->default(0)->after('views_count');
            $table->index(['status', 'published_at']);
        });
    }

    public function down(): void
    {
        Schema::table('articles', function (Blueprint $table) {
            $table->dropIndex(['status', 'published_at']);
            $table->dropConstrainedForeignId('category_id');
            $table->dropColumn([
                'status',
                'meta_title',
                'meta_description',
                'og_image',
                'views_count',
                'shares_count',
            ]);
        });
    }
};
