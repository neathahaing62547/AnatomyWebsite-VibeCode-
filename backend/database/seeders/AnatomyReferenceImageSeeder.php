<?php

namespace Database\Seeders;

use App\Models\AnatomyReferenceImage;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class AnatomyReferenceImageSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('data/mint-anatomy-images.json');
        if (! File::exists($path)) {
            $this->command?->warn('Mint image manifest is missing. Run npm run import:mint-images in frontend first.');
            return;
        }

        $images = json_decode(File::get($path), true, flags: JSON_THROW_ON_ERROR);
        foreach (array_chunk($images, 100) as $batch) {
            foreach ($batch as $image) {
                AnatomyReferenceImage::updateOrCreate(
                    ['image_id' => $image['image_id']],
                    $image,
                );
            }
        }
        $this->command?->info('Imported '.count($images).' Mint anatomy reference images.');
    }
}
