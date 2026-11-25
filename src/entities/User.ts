import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("User_pkey", ["id"], { unique: true })
@Entity("User", { schema: "public" })
export class User {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("text", { name: "deviceId" })
  deviceId!: string;

  @Column("bigint", { name: "appId" })
  appId!: string;

  @Column("text", { name: "username", nullable: true })
  username!: string | null;

  @Column("bigint", { name: "currentNativeVersionId", nullable: true })
  currentNativeVersionId!: string | null;

  @Column("bigint", { name: "currentBundleId", nullable: true })
  currentBundleId!: string | null;

  @Column("bigint", { name: "bundleId", nullable: true })
  bundleId!: string | null;

  @Column("timestamp with time zone", { name: "createAt" })
  createAt!: Date;

  @Column("timestamp with time zone", { name: "updateAt" })
  updateAt!: Date;
}
