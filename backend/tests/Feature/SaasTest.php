<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SaasTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_access_profile(): void
    {
        $res = $this->postJson('/api/auth/register', [
            'name' => 'Koffi',
            'email' => 'koffi@example.com',
            'password' => 'secret123',
        ]);

        $res->assertStatus(201)->assertJsonStructure(['user', 'token']);
        $token = $res->json('token');

        $this->withToken($token)
            ->getJson('/api/profile')
            ->assertStatus(200)
            ->assertJsonPath('user.email', 'koffi@example.com');
    }

    public function test_regular_user_cannot_access_admin_stats(): void
    {
        $user = User::create([
            'name' => 'User',
            'email' => 'user@example.com',
            'password' => Hash::make('secret123'),
            'role' => 'user',
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/admin/stats')
            ->assertStatus(403);
    }

    public function test_admin_can_access_admin_stats(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin@togojobs.tg',
            'password' => Hash::make('admin1234'),
            'role' => 'admin',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/stats')
            ->assertStatus(200)
            ->assertJsonStructure(['users_count', 'active_jobs_count', 'sources_count', 'sources', 'logs']);
    }
}
