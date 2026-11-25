import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("App_pkey", ["id"], { unique: true })
@Entity("App", { schema: "public" })
export class App {
  @PrimaryGeneratedColumn({ type: "bigint", name: "id" })
  id!: string;

  @Column("text", { name: "name" })
  name!: string;

  @Column("text", { name: "repoLink" })
  repoLink!: string;

  @Column("text", { name: "description", nullable: true })
  description!: string | null;

  @Column("timestamp with time zone", { name: "createdAt" })
  createdAt!: Date;
}
