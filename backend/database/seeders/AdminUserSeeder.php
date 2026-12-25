<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = (string) env('ADMIN_EMAIL', 'admin@togojobs.tg');
        $password = (string) env('ADMIN_PASSWORD', '');

        if ($password === '') {
            $this->command?->warn('ADMIN_PASSWORD non défini dans .env : création de l’administrateur ignorée.');

            return;
        }

        User::updateOrCreate(
            ['email' => $email],
            [
                'name' => 'Administrateur Kekeli Emploi',
                'password' => Hash::make($password),
                'role' => 'admin',
            ]
        );
    }
}
