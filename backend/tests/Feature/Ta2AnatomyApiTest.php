<?php

namespace Tests\Feature;

use App\Models\Ta2AnatomyRecord;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Ta2AnatomyApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_ta2_search_returns_terminology_and_verified_geometry_mapping(): void
    {
        Ta2AnatomyRecord::query()->create([
            'ta2_id' => '2887',
            'english_name' => 'Oesophagus',
            'latin_name' => 'Oesophagus',
            'translations' => ['Français' => 'Oesophage'],
            'blender_object_name' => 'oesophagus',
            'glb_model_path' => '/landing/models/organs-thorax.glb',
            'match_status' => 'exact_name',
        ]);

        $this->getJson('/api/v1/anatomy/ta2/search?q=Oesoph')
            ->assertOk()
            ->assertJsonPath('data.0.ta2_id', '2887')
            ->assertJsonPath('data.0.blender_object_name', 'oesophagus')
            ->assertJsonPath('data.0.translations.Français', 'Oesophage');
    }

    public function test_ta2_details_include_available_parent_and_children(): void
    {
        Ta2AnatomyRecord::query()->create(['ta2_id' => '100', 'english_name' => 'Digestive system']);
        Ta2AnatomyRecord::query()->create(['ta2_id' => '101', 'english_name' => 'Stomach', 'parent_ta2_id' => '100']);

        $this->getJson('/api/v1/anatomy/ta2/100')
            ->assertOk()
            ->assertJsonPath('data.children.0.ta2_id', '101')
            ->assertJsonPath('data.children.0.english_name', 'Stomach');
        $this->getJson('/api/v1/anatomy/ta2/101')
            ->assertOk()
            ->assertJsonPath('data.parent.ta2_id', '100');
    }

    public function test_ta2_summary_reports_available_match_counts(): void
    {
        Ta2AnatomyRecord::query()->create(['ta2_id' => '1', 'english_name' => 'Mapped', 'match_status' => 'exact_name']);
        Ta2AnatomyRecord::query()->create(['ta2_id' => '2', 'english_name' => 'Terminology only']);

        $this->getJson('/api/v1/anatomy/ta2/summary')
            ->assertOk()
            ->assertJsonPath('data.total_ta2_records', 2)
            ->assertJsonPath('data.matched_records', 1)
            ->assertJsonPath('data.unmatched_records', 1);
    }
}
