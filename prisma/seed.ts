import "dotenv/config";

import {
  PrismaClient,
  CustomFieldType,
} from "../src/generated/prisma/client";

const prisma = new PrismaClient();

const TENANT_A_ID =
  "11111111-1111-1111-1111-111111111111";

const TENANT_B_ID =
  "22222222-2222-2222-2222-222222222222";

const USER_A_ID =
  "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

const USER_B_ID =
  "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";



  async function main() {
  console.log("Starting seed...");

  await resetDatabase();
  await seedCustomFields();
}


//Clean Database 

async function resetDatabase() {
  console.log("Cleaning existing data...");

  await prisma.leadCustomFieldValue.deleteMany();

  await prisma.customField.deleteMany();

  await prisma.lead.deleteMany();

  console.log("Database cleaned");
}



//Create Custom Field Seed Data


const tenantACustomFields = [
  {
    tenantId: TENANT_A_ID,
    label: "City",
    type: CustomFieldType.STRING,
  },
  {
    tenantId: TENANT_A_ID,
    label: "Budget",
    type: CustomFieldType.NUMBER,
  },
  {
    tenantId: TENANT_A_ID,
    label: "Visited Site",
    type: CustomFieldType.BOOLEAN,
  },
  {
    tenantId: TENANT_A_ID,
    label: "Move Date",
    type: CustomFieldType.DATE,
  },
];

const tenantBCustomFields = [
  {
    tenantId: TENANT_B_ID,
    label: "Source",
    type: CustomFieldType.STRING,
  },
  {
    tenantId: TENANT_B_ID,
    label: "Priority",
    type: CustomFieldType.STRING,
  },
];


async function seedCustomFields() {
  console.log("Creating custom fields...");

  await prisma.customField.createMany({
    data: [
      ...tenantACustomFields,
      ...tenantBCustomFields,
    ],
  });

  console.log("Custom fields created");
}


main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });