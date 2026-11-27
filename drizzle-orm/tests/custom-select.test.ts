import { RDSDataClient } from '@aws-sdk/client-rds-data';
import { expect, test } from 'vitest';

import { drizzle } from '~/aws-data-api/pg';
import { customType, integer, PgDialect, pgTable } from '~/pg-core';
import { sql } from '~/sql/sql';

const db = drizzle(new RDSDataClient(), {
	database: '',
	resourceArn: '',
	secretArn: '',
});

const geometry = customType<{ data: string }>({
	dataType() {
		return 'geometry';
	},
	toSelect(column) {
		return sql`ST_AsText(${column})`;
	},
});

test('custom type toSelect wraps the column in the select list', () => {
	const t = pgTable('places', {
		id: integer('id').primaryKey(),
		geom: geometry('geom'),
	});

	const query = new PgDialect().sqlToQuery(db.select().from(t).getSQL());

	expect(query.sql).toBe('select "id", ST_AsText("geom") from "places"');
});

test('custom type without toSelect selects the plain column', () => {
	const plain = customType<{ data: string }>({
		dataType() {
			return 'geometry';
		},
	});

	const t = pgTable('places', {
		id: integer('id').primaryKey(),
		geom: plain('geom'),
	});

	const query = new PgDialect().sqlToQuery(db.select().from(t).getSQL());

	expect(query.sql).toBe('select "id", "geom" from "places"');
});
