class Branch {
  constructor(
    private readonly name: string,
    private readonly commit: string,
  ) {}

  public getName() {
    return this.name;
  }

  public getCommit() {
    return this.commit;
  }
}

export class GetBranchsResponse {
  public static Branch = Branch;
  constructor(private readonly branchs: Branch[]) {}
  getBranchs() {
    return this.branchs;
  }
}
