<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            SourceSeeder::class,
            ArticleCategorySeeder::class,
            AdminUserSeeder::class,
            ArticleSeeder::class,
        ]);
    }
}
