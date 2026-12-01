export class GetBundleResponse {
  constructor(private readonly links: string[]) {}

  public getLinks() {
    return this.links;
  }
}
