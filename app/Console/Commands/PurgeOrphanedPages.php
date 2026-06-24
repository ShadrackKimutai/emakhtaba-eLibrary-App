<?php

namespace App\Console\Commands;

use App\Models\ResourcePageImage;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class PurgeOrphanedPages extends Command
{
    protected $signature   = 'pages:purge-orphaned';
    protected $description = 'Delete reading page images (page 2+) for resources with no active borrows';

    public function handle(): int
    {
        // Resource IDs that have reading pages but no active borrow
        $orphanedResourceIds = ResourcePageImage::where('page_number', '>', 1)
            ->whereNotIn('resource_id', function ($q) {
                $q->select('resource_id')
                    ->from('borrowing_records')
                    ->where('is_returned', false)
                    ->where('expires_at', '>', now());
            })
            ->distinct()
            ->pluck('resource_id');

        if ($orphanedResourceIds->isEmpty()) {
            $this->info('No orphaned pages found.');
            return self::SUCCESS;
        }

        $filesDeleted = 0;
        $recordsDeleted = 0;

        foreach ($orphanedResourceIds as $resourceId) {
            $pages = ResourcePageImage::where('resource_id', $resourceId)
                ->where('page_number', '>', 1)
                ->get();

            foreach ($pages as $page) {
                $path = public_path($page->image_path);
                if (file_exists($path)) {
                    unlink($path);
                    $filesDeleted++;
                }
            }

            $recordsDeleted += ResourcePageImage::where('resource_id', $resourceId)
                ->where('page_number', '>', 1)
                ->delete();
        }

        $this->info("Purged {$filesDeleted} files and {$recordsDeleted} DB records across {$orphanedResourceIds->count()} resource(s).");

        return self::SUCCESS;
    }
}
