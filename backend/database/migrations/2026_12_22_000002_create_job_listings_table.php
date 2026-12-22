<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('job_listings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('source_id')->constrained('sources')->cascadeOnDelete();
            $table->string('external_hash', 64)->unique();
            $table->string('title');
            $table->string('company')->nullable();
            $table->string('location')->nullable();
            $table->string('job_type')->default('Autre'); // Stage, CDI, CDD, Freelance, Autre
            $table->string('category')->nullable();
            $table->text('summary')->nullable();
            $table->string('source_url');
            $table->timestamp('published_at')->nullable();
            $table->timestamp('deadline_at')->nullable();
            $table->string('status')->default('active'); // active, expired
            $table->timestamps();

            $table->index(['status', 'job_type', 'location']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('job_listings');
    }
};
