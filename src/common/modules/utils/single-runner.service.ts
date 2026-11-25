import { Injectable } from '@nestjs/common';

@Injectable()
export class SingleRunner {
  private readonly handleMap = new Map<String, () => Promise<any>>();

  public async run<T>(key: string, handle: () => Promise<T>) {
    let pending = this.handleMap.get(key) as () => Promise<T>;
    if (!pending) {
      pending = handle;
    }
    const result = await pending();
    await this.handleMap.delete(key);
    return result;
  }
}
