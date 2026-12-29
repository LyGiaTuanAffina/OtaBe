import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("BundleErrorReport_pkey", ["id"], { unique: true })
@Entity("BundleErrorReport", { schema: "public" })
export class BundleErrorReport {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("text", { name: "deviceId" })
  deviceId!: string;

  @Column("bigint", { name: "bundleId" })
  bundleId!: string;

  @Column("text", { name: "message" })
  message!: string;

  @Column("timestamp with time zone", { name: "createAt" })
  createAt!: Date;
}
