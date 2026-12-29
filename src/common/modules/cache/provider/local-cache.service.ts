import { CacheService } from '../cache.service';

export class LocalCacheService extends CacheService {
  private readonly dataMap = new Map<String, any>();

  constructor() {
    super();
  }

  async set<T>(key: string, object: T): Promise<void> {
    this.dataMap.set(key, object);
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = this.dataMap.get(key);
    if (!raw) {
      return null;
    }
    return raw as T;
  }

  async delete(key: string): Promise<void> {
    this.dataMap.delete(key);
  }

  async deleteByPrefix(prefix: string): Promise<void> {
    for (const key of this.dataMap.keys()) {
      if (key.startsWith(prefix)) {
        this.dataMap.delete(key);
      }
    }
  }
}
