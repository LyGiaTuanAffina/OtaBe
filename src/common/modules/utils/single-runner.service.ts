import { Injectable } from '@nestjs/common';

@Injectable()
export class SingleRunner {
  private readonly handleMap = new Map<String, Promise<any>>();

  public async run<T>(key: string, handle: () => Promise<T>) {
    try {
      let pending = this.handleMap.get(key) as Promise<T>;
      if (!pending) {
        pending = handle();
        this.handleMap.set(key, pending);
      }
      const result = await pending;
      return result;
    } finally {
      this.handleMap.delete(key);
    }
  }
}
