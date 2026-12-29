import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("Rollback_pkey", ["id"], { unique: true })
@Index("rollback_currentbundleid_unique", ["currentBundleId"], { unique: true })
@Entity("Rollback", { schema: "public" })
export class Rollback {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("bigint", { name: "currentBundleId" })
  currentBundleId!: string;

  @Column("bigint", { name: "targetBundleId" })
  targetBundleId!: string;

  @Column("timestamp with time zone", { name: "createAt" })
  createAt!: Date;

  @Column("timestamp with time zone", { name: "updateAt" })
  updateAt!: Date;
}
