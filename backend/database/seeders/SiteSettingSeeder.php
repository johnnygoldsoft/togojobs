<?php

namespace Database\Seeders;

use App\Models\SiteSetting;
use Illuminate\Database\Seeder;

class SiteSettingSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            'site_name' => 'Kekeli Emploi',
            'site_tagline' => 'Trouvez l’offre, suivez chaque candidature et préparez votre entretien au Togo.',
            'meta_title' => 'Kekeli Emploi — Offres d’emploi et de stages au Togo',
            'meta_description' => 'Offres d’emploi et de stages au Togo, collectées automatiquement. Suivez vos candidatures, recevez des alertes et préparez vos entretiens.',
            'contact_email' => 'contact@kekeliemploi.tg',
            'social_telegram' => '',
        ];

        foreach ($defaults as $key => $value) {
            SiteSetting::firstOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
