import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("User_deviceId_key", ["deviceId"], { unique: true })
@Index("User_pkey", ["id"], { unique: true })
@Entity("User", { schema: "public" })
export class User {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("text", { name: "deviceId", unique: true })
  deviceId!: string;

  @Column("text", { name: "userPhone", nullable: true })
  userPhone!: string | null;

  @Column("bigint", { name: "nativeVersionId" })
  nativeVersionId!: string;

  @Column("bigint", { name: "currentBundleId", nullable: true })
  currentBundleId!: string | null;

  @Column("bigint", { name: "bundleId", nullable: true })
  bundleId!: string | null;

  @Column("bigint", { name: "targetBundleId", nullable: true })
  targetBundleId!: string | null;

  @Column("timestamp with time zone", { name: "createAt" })
  createAt!: Date;

  @Column("timestamp with time zone", { name: "updateAt" })
  updateAt!: Date;
}
