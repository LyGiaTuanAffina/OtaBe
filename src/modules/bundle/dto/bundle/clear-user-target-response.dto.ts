export class ClearUserTargetResponse {
  constructor(private readonly quantity: number) {}

  public getQuantity() {
    return this.quantity;
  }
}
