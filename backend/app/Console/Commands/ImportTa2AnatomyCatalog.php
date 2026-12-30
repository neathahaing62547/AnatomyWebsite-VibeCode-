<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ImportTa2AnatomyCatalog extends Command
{
    protected $signature = 'anatomy:import-ta2 {--manifest= : Path to the generated TA2/Z-Anatomy mapping manifest}';
    protected $description = 'Import TA2 terminology and verified Z-Anatomy GLB mappings idempotently';

    public function handle(): int
    {
        $manifestPath = $this->option('manifest') ?: base_path('database/data/ta2-z-anatomy-map.json');
        if (! is_file($manifestPath)) {
            $this->error("TA2 map manifest not found: {$manifestPath}");
            $this->line('Generate it with: cd frontend && npm run map:ta2-z-anatomy');
            return self::FAILURE;
        }

        $manifest = json_decode(file_get_contents($manifestPath), true, flags: JSON_THROW_ON_ERROR);
        $records = $manifest['records'] ?? [];
        $now = now();
        $rows = [];

        foreach ($records as $record) {
            $translations = $record['translations'] ?? [];
            $translation = collect($translations)->mapWithKeys(fn ($value, $key) => [Str::lower(Str::ascii($key)) => $value]);
            $rows[] = [
                'ta2_id' => (string) $record['ta2_id'],
                'english_name' => (string) $record['english_name'],
                'latin_name' => $record['latin_name'] ?: null,
                'french_name' => $translation->get('francais'),
                'spanish_name' => $translation->get('espanol'),
                'portuguese_name' => $translation->get('portugues'),
                'italian_name' => $translation->get('italiano'),
                'parsi_name' => $translation->get('parsi'),
                'translations' => json_encode($translations, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'parent_ta2_id' => $record['parent_ta2_id'] ?: null,
                'category' => $record['category'] ?: null,
                'system' => $record['system'] ?: null,
                'blender_object_name' => $record['blender_object_name'] ?: null,
                'glb_model_path' => $record['glb_model_path'] ?: null,
                'match_status' => $record['match_status'] ?: 'unmatched',
                'match_metadata' => json_encode($record['match_metadata'] ?? [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        $updates = [
            'english_name', 'latin_name', 'french_name', 'spanish_name', 'portuguese_name',
            'italian_name', 'parsi_name', 'translations', 'parent_ta2_id', 'category', 'system',
            'blender_object_name', 'glb_model_path', 'match_status', 'match_metadata', 'updated_at',
        ];

        DB::transaction(function () use ($rows, $updates): void {
            foreach (array_chunk($rows, 400) as $batch) {
                DB::table('ta2_anatomy_records')->upsert($batch, ['ta2_id'], $updates);
            }
        });

        $byStatus = DB::table('ta2_anatomy_records')
            ->select('match_status', DB::raw('count(*) as total'))
            ->groupBy('match_status')
            ->pluck('total', 'match_status')
            ->map(fn ($total) => (int) $total)
            ->all();
        $unmatchedIds = DB::table('ta2_anatomy_records')->where('match_status', 'unmatched')->orderBy('ta2_id')->pluck('ta2_id')->all();
        $report = array_merge($manifest['report'] ?? [], [
            'database_records' => DB::table('ta2_anatomy_records')->count(),
            'match_status_counts' => $byStatus,
            'exact_id_matches' => $byStatus['exact_id'] ?? 0,
            'verified_name_matches' => $byStatus['exact_name'] ?? 0,
            'verified_alias_matches' => $byStatus['verified_side_suffix_alias'] ?? 0,
            'ambiguous_matches' => $byStatus['ambiguous'] ?? 0,
            'unmatched_ta2_ids' => $unmatchedIds,
            'total_exported_3d_objects' => count($manifest['objects'] ?? []),
        ]);
        file_put_contents(
            base_path('database/data/ta2-z-anatomy-import-report.json'),
            json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES).PHP_EOL,
        );

        $this->info('TA2 import complete. '.$report['database_records'].' records are stored.');
        $this->table(['Match status', 'Records'], collect($byStatus)->map(fn ($count, $status) => [$status, $count])->values()->all());
        return self::SUCCESS;
    }
}
