export class BaseGetResponse<T> {
  constructor(
    private readonly list: T[],
    private readonly quanity: number,
  ) {}

  public getList() {
    return this.list;
  }

  public getQuanity() {
    return this.quanity;
  }
}
