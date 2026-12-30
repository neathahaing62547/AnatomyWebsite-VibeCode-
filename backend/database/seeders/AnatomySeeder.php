<?php

namespace Database\Seeders;

use App\Models\AnatomyStructure;
use App\Models\AnatomySystem;
use App\Models\AnatomyTranslation;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AnatomySeeder extends Seeder
{
    public function run(): void
    {
        $systems = [
            ['skeletal', 'Skeletal', 'ប្រព័ន្ធគ្រោងឆ្អឹង', 'Squelettique'],
            ['muscular', 'Muscular', 'ប្រព័ន្ធសាច់ដុំ', 'Musculaire'],
            ['nervous', 'Nervous', 'ប្រព័ន្ធប្រសាទ', 'Nerveux'],
            ['circulatory', 'Cardiovascular', 'ប្រព័ន្ធសរសៃឈាមបេះដូង', 'Cardiovasculaire'],
            ['lymphatic', 'Lymphatic', 'ប្រព័ន្ធទឹករងៃ', 'Lymphatique'],
            ['respiratory', 'Respiratory', 'ប្រព័ន្ធដង្ហើម', 'Respiratoire'],
            ['digestive', 'Digestive', 'ប្រព័ន្ធរំលាយអាហារ', 'Digestif'],
            ['urinary', 'Urinary', 'ប្រព័ន្ធទឹកនោម', 'Urinaire'],
            ['reproductive', 'Reproductive', 'ប្រព័ន្ធបន្តពូជ', 'Reproducteur'],
            ['endocrine', 'Endocrine', 'ប្រព័ន្ធអង់ដូគ្រីន', 'Endocrinien'],
            ['integumentary', 'Integumentary', 'ប្រព័ន្ធស្បែក', 'Tégumentaire'],
        ];

        foreach ($systems as [$slug, $en, $km, $fr]) {
            $system = AnatomySystem::create(['id' => (string) Str::uuid(), 'slug' => $slug, 'icon' => $slug]);
            $structure = AnatomyStructure::create([
                'id' => (string) Str::uuid(),
                'system_id' => $system->id,
                'slug' => $slug,
                'object_id' => 'system_'.$slug,
                'scientific_name' => null,
                'structure_type' => 'system',
                'exploded_y' => 0,
            ]);
            AnatomyTranslation::create(['id' => (string) Str::uuid(), 'structure_id' => $structure->id, 'locale' => 'en', 'name' => $en, 'description' => 'Educational overview for the '.$en.' system.']);
            AnatomyTranslation::create(['id' => (string) Str::uuid(), 'structure_id' => $structure->id, 'locale' => 'km', 'name' => $km, 'description' => 'មាតិកាអប់រំសម្រាប់'.$km.'.']);
            AnatomyTranslation::create(['id' => (string) Str::uuid(), 'structure_id' => $structure->id, 'locale' => 'fr', 'name' => $fr, 'description' => 'Présentation pédagogique du système '.$fr.'.']);
        }

        $heartSystem = AnatomySystem::where('slug', 'circulatory')->firstOrFail();
        $heart = AnatomyStructure::create([
            'id' => (string) Str::uuid(),
            'system_id' => $heartSystem->id,
            'slug' => 'heart',
            'object_id' => 'organ_heart',
            'scientific_name' => 'Cor',
            'structure_type' => 'organ',
            'exploded_y' => 1,
        ]);
        AnatomyTranslation::create(['id' => (string) Str::uuid(), 'structure_id' => $heart->id, 'locale' => 'en', 'name' => 'Heart', 'scientific_name' => 'Cor', 'description' => 'A muscular organ that pumps blood through the circulatory system.', 'function' => 'Circulates blood.', 'location' => 'Thoracic cavity, between the lungs.']);
        AnatomyTranslation::create(['id' => (string) Str::uuid(), 'structure_id' => $heart->id, 'locale' => 'km', 'name' => 'បេះដូង', 'scientific_name' => 'Cor', 'description' => 'សរីរាង្គសាច់ដុំដែលបូមឈាមឆ្លងកាត់ប្រព័ន្ធឈាមរត់។', 'function' => 'ឈាមរត់ទូទាំងរាងកាយ។', 'location' => 'នៅក្នុងទ្រូង ស្ថិតនៅចន្លោះសួតទាំងពីរ។']);
        AnatomyTranslation::create(['id' => (string) Str::uuid(), 'structure_id' => $heart->id, 'locale' => 'fr', 'name' => 'Cœur', 'scientific_name' => 'Cor', 'description' => 'Organe musculaire qui pompe le sang dans tout le système circulatoire.', 'function' => 'Fait circuler le sang.', 'location' => 'Cavité thoracique, entre les poumons.']);
    }
}
