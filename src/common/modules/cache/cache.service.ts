export abstract class CacheService {
  abstract set(key: string, object: any): Promise<void>;

  abstract get<T>(key: string): Promise<T | null>;

  abstract delete(key: string): Promise<void>;

  abstract deleteByPrefix(prefix: string): Promise<void>;
}
