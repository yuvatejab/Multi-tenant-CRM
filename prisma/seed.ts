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

  const leads = await seedLeads();

  console.log(`Created ${leads.length} leads`);

  await seedCustomFieldValues();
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

//Custom Fields entities fo Tenant A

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


//Custom field entities for tenant B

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


//Custom Lead Seed Entities

const tenantALeads = [
  {
    tenantId: TENANT_A_ID,
    userId: USER_A_ID,
    assignedTo: USER_A_ID,
    name: "Rahul Sharma",
    phone: "9876543210",
    countryCode: "+91",
    e164: "+919876543210",
    email: "rahul@example.com",
  },

  {
    tenantId: TENANT_A_ID,
    userId: USER_A_ID,
    assignedTo: USER_A_ID,
    name: "Priya Singh",
    phone: "9876543211",
    countryCode: "+91",
    e164: "+919876543211",
    email: "priya@example.com",
  },

  {
    tenantId: TENANT_A_ID,
    userId: USER_A_ID,
    assignedTo: USER_A_ID,
    name: "Arjun Reddy",
    phone: "9876543212",
    countryCode: "+91",
    e164: "+919876543212",
    email: "arjun@example.com",
  },

  {
    tenantId: TENANT_A_ID,
    userId: USER_A_ID,
    assignedTo: USER_A_ID,
    name: "Neha Patel",
    phone: "9876543213",
    countryCode: "+91",
    e164: "+919876543213",
    email: "neha@example.com",
  },

  {
    tenantId: TENANT_A_ID,
    userId: USER_A_ID,
    assignedTo: USER_A_ID,
    name: "Vikram Kumar",
    phone: "9876543214",
    countryCode: "+91",
    e164: "+919876543214",
    email: "vikram@example.com",
  },

  {
    tenantId: TENANT_A_ID,
    userId: USER_A_ID,
    assignedTo: USER_A_ID,
    name: "Ananya Gupta",
    phone: "9876543215",
    countryCode: "+91",
    e164: "+919876543215",
    email: "ananya@example.com",
  },

  {
    tenantId: TENANT_A_ID,
    userId: USER_A_ID,
    assignedTo: USER_A_ID,
    name: "Karan Mehta",
    phone: "9876543216",
    countryCode: "+91",
    e164: "+919876543216",
    email: "karan@example.com",
  },

  {
    tenantId: TENANT_A_ID,
    userId: USER_A_ID,
    assignedTo: USER_A_ID,
    name: "Sneha Rao",
    phone: "9876543217",
    countryCode: "+91",
    e164: "+919876543217",
    email: "sneha@example.com",
  },
];



const tenantBLeads = [
  {
    tenantId: TENANT_B_ID,
    userId: USER_B_ID,
    assignedTo: USER_B_ID,
    name: "John Doe",
    phone: "9876543220",
    countryCode: "+1",
    e164: "+19876543220",
    email: "john@example.com",
  },

  {
    tenantId: TENANT_B_ID,
    userId: USER_B_ID,
    assignedTo: USER_B_ID,
    name: "Alice Smith",
    phone: "9876543221",
    countryCode: "+1",
    e164: "+19876543221",
    email: "alice@example.com",
  },

  {
    tenantId: TENANT_B_ID,
    userId: USER_B_ID,
    assignedTo: USER_B_ID,
    name: "Bob Wilson",
    phone: "9876543222",
    countryCode: "+1",
    e164: "+19876543222",
    email: "bob@example.com",
  },

  {
    tenantId: TENANT_B_ID,
    userId: USER_B_ID,
    assignedTo: USER_B_ID,
    name: "Emma Brown",
    phone: "9876543223",
    countryCode: "+1",
    e164: "+19876543223",
    email: "emma@example.com",
  },
];


const tenantACustomFieldValues = [
  {
    lead: "Rahul Sharma",
    city: "Hyderabad",
    budget: 50000,
    visitedSite: true,
    moveDate: new Date("2026-09-01"),
  },
  {
    lead: "Priya Singh",
    city: "Hyderabad",
    budget: 75000,
    visitedSite: false,
    moveDate: new Date("2026-10-15"),
  },
  {
    lead: "Arjun Reddy",
    city: "Mumbai",
    budget: 100000,
    visitedSite: true,
    moveDate: new Date("2026-11-01"),
  },
  {
    lead: "Neha Patel",
    city: "Bangalore",
    budget: 65000,
    visitedSite: false,
    moveDate: new Date("2026-12-01"),
  },
  {
    lead: "Vikram Kumar",
    city: "Chennai",
    budget: 80000,
    visitedSite: true,
    moveDate: new Date("2026-09-20"),
  },
  {
    lead: "Ananya Gupta",
    city: "Pune",
    budget: 55000,
    visitedSite: false,
    moveDate: new Date("2026-10-01"),
  },
  {
    lead: "Karan Mehta",
    city: "Mumbai",
    budget: 120000,
    visitedSite: true,
    moveDate: new Date("2026-11-15"),
  },
  {
    lead: "Sneha Rao",
    city: "Hyderabad",
    budget: 70000,
    visitedSite: true,
    moveDate: new Date("2026-12-20"),
  },
];



const tenantBCustomFieldValues = [
  {
    lead: "John Doe",
    source: "Website",
    priority: "High",
  },
  {
    lead: "Alice Smith",
    source: "Referral",
    priority: "Medium",
  },
  {
    lead: "Bob Wilson",
    source: "Website",
    priority: "Low",
  },
  {
    lead: "Emma Brown",
    source: "Advertisement",
    priority: "High",
  },
];


async function getFieldMap() {
  const fields = await prisma.customField.findMany();

  return fields.reduce<Record<string, string>>((map, field) => {
    map[field.label] = field.id;
    return map;
  }, {});
}



async function getLeadMap() {
  const leads = await prisma.lead.findMany();

  return leads.reduce<Record<string, string>>((map, lead) => {
    map[lead.name] = lead.id;
    return map;
  }, {});
}


async function seedLeads() {
  console.log("Creating leads...");

const createdLeads = [];

const allLeads = [
  ...tenantALeads,
  ...tenantBLeads,
];

for (const lead of allLeads) {
  createdLeads.push(
    await prisma.lead.create({
      data: lead,
    })
  );
}

  console.log("Leads created");

  return createdLeads;
}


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


async function seedCustomFieldValues() {
  console.log("Creating custom field values...");

  const fieldMap = await getFieldMap();

  const leadMap = await getLeadMap();

  const records = [];

  for (const leadData of tenantACustomFieldValues) {
    records.push({
      leadId: leadMap[leadData.lead],
      fieldId: fieldMap["City"],
      stringValue: leadData.city,
    });

    records.push({
      leadId: leadMap[leadData.lead],
      fieldId: fieldMap["Budget"],
      numberValue: leadData.budget,
    });

    records.push({
      leadId: leadMap[leadData.lead],
      fieldId: fieldMap["Visited Site"],
      booleanValue: leadData.visitedSite,
    });

    records.push({
      leadId: leadMap[leadData.lead],
      fieldId: fieldMap["Move Date"],
      dateValue: leadData.moveDate,
    });
  }

  console.log(`Prepared ${records.length} custom field values`);

  await prisma.leadCustomFieldValue.createMany({
    data: records,
  });

  console.log("Custom field values created");
}


main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });