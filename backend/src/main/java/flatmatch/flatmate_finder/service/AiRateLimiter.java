package flatmatch.flatmate_finder.service;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Thread-safe, bounded per-client sliding-window rate limiter for AI search requests.
 */
public class AiRateLimiter {

    private static final int DEFAULT_MAX_KEYS = 2048;

    private final int maxRequests;
    private final long windowMillis;
    private final Clock clock;
    private final int maxKeys;
    private final Map<String, Deque<Long>> buckets = new LinkedHashMap<>(64, 0.75f, true);

    public AiRateLimiter(int maxRequests, Duration window, Clock clock) {
        this(maxRequests, window, clock, DEFAULT_MAX_KEYS);
    }

    public AiRateLimiter(int maxRequests, Duration window, Clock clock, int maxKeys) {
        this.maxRequests = Math.max(1, maxRequests);
        this.windowMillis = Math.max(1000L, window.toMillis());
        this.clock = clock;
        this.maxKeys = Math.max(16, maxKeys);
    }

    /**
     * Records a request attempt for {@code key}.
     *
     * @return 0 if allowed; otherwise positive number of seconds to wait before retrying.
     */
    public synchronized long tryAcquire(String key) {
        long now = clock.millis();
        long cutoff = now - windowMillis;
        String safeKey = (key == null || key.isBlank()) ? "anonymous" : key;

        Deque<Long> timestamps = buckets.computeIfAbsent(safeKey, k -> new ArrayDeque<>());
        while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
            timestamps.pollFirst();
        }

        if (timestamps.size() >= maxRequests) {
            long oldest = timestamps.peekFirst();
            long waitMillis = Math.max(1000L, (oldest + windowMillis) - now);
            return (waitMillis + 999L) / 1000L;
        }

        timestamps.addLast(now);
        evictIfOversized();
        return 0L;
    }

    private void evictIfOversized() {
        Iterator<Map.Entry<String, Deque<Long>>> it = buckets.entrySet().iterator();
        while (buckets.size() > maxKeys && it.hasNext()) {
            it.next();
            it.remove();
        }
    }
}
