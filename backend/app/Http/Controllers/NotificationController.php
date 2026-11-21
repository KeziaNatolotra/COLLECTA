<?php

namespace App\Http\Controllers;

use App\Models\UserNotificationSetting;
use App\Support\ApiPagination;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    private const DEFAULT_PREFERENCES = [
        'upcoming_due' => true,
        'overdue' => true,
        'sync_result' => true,
    ];

    public function index(Request $request)
    {
        $notifications = $request->user()
            ->notifications()
            ->latest()
            ->simplePaginate(ApiPagination::PER_PAGE);

        $notifications->getCollection()->transform(function ($notification) {
            $data = $notification->data;

            foreach (['title', 'message'] as $field) {
                if (isset($data[$field]) && is_string($data[$field])) {
                    $data[$field] = __($data[$field]);
                }
            }

            $notification->data = $data;

            return $notification;
        });

        return response()->json($notifications);
    }

    public function unreadCount(Request $request)
    {
        return response()->json([
            'count' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function markAllRead(Request $request)
    {
        $now = now();
        $updated = $request->user()->unreadNotifications()->update([
            'read_at' => $now,
            'updated_at' => $now,
        ]);

        return response()->json(['updated' => $updated]);
    }

    public function settings(Request $request)
    {
        $settings = UserNotificationSetting::query()
            ->firstOrCreate(
                ['user_id' => $request->user()->id],
                ['preferences' => self::DEFAULT_PREFERENCES]
            );

        return response()->json([
            'preferences' => $settings->preferences,
        ]);
    }

    public function updateSettings(Request $request)
    {
        $validated = $request->validate([
            'preferences' => ['required', 'array'],
            'preferences.upcoming_due' => ['sometimes', 'boolean'],
            'preferences.overdue' => ['sometimes', 'boolean'],
            'preferences.sync_result' => ['sometimes', 'boolean'],
        ]);

        $settings = UserNotificationSetting::query()->firstOrCreate(
            ['user_id' => $request->user()->id],
            ['preferences' => self::DEFAULT_PREFERENCES]
        );
        $current = $settings->preferences ?? self::DEFAULT_PREFERENCES;

        $preferences = array_replace(
            self::DEFAULT_PREFERENCES,
            $current,
            $validated['preferences']
        );

        UserNotificationSetting::query()->updateOrCreate(
            ['user_id' => $request->user()->id],
            ['preferences' => $preferences]
        );

        return response()->json(['preferences' => $preferences]);
    }

    public function markRead(Request $request, string $notification)
    {
        $item = $request->user()->notifications()->whereKey($notification)->firstOrFail();
        $item->markAsRead();

        return response()->json(['read_at' => $item->fresh()->read_at]);
    }
}
