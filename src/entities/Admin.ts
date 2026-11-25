import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("Admin_pkey", ["id"], { unique: true })
@Entity("Admin", { schema: "public" })
export class Admin {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("timestamp with time zone", { name: "createdAt" })
  createdAt!: Date;

  @Column("text", { name: "username" })
  username!: string;

  @Column("text", { name: "password" })
  password!: string;

  @Column("timestamp with time zone", { name: "updatedAt" })
  updatedAt!: Date;

  @Column("text", { name: "avatar", nullable: true })
  avatar!: string | null;
}
