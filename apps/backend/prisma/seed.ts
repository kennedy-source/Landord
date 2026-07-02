import { PrismaClient, UserRole, UserStatus, OrganizationStatus, PropertyType, PropertyStatus, UnitType, UnitStatus, TenantStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Hash password for all users
  const passwordHash = await bcrypt.hash('Password123!', 12);

  // Create Sample Organization
  const organization = await prisma.organization.upsert({
    where: { slug: 'acme-properties' },
    update: {},
    create: {
      id: 'clxorg001',
      name: 'Acme Properties',
      slug: 'acme-properties',
      email: 'contact@acme.com',
      phone: '+254712345678',
      address: '123 Main Street, Nairobi, Kenya',
      country: 'KE',
      status: OrganizationStatus.ACTIVE,
    },
  });
  console.log('Created Organization:', organization.name);

  // Create Landlord User
  const landlord = await prisma.user.upsert({
    where: { organizationId_email: { organizationId: organization.id, email: 'landlord@acme.com' } },
    update: {},
    create: {
      id: 'clxuser001',
      organizationId: organization.id,
      email: 'landlord@acme.com',
      passwordHash,
      firstName: 'John',
      lastName: 'Landlord',
      role: UserRole.LANDLORD,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });
  console.log('Created Landlord:', landlord.email);

  // Create Property Manager User
  const propertyManager = await prisma.user.upsert({
    where: { organizationId_email: { organizationId: organization.id, email: 'manager@acme.com' } },
    update: {},
    create: {
      id: 'clxuser002',
      organizationId: organization.id,
      email: 'manager@acme.com',
      passwordHash,
      firstName: 'Jane',
      lastName: 'Manager',
      role: UserRole.PROPERTY_MANAGER,
      status: UserStatus.ACTIVE,
      emailVerified: true,
    },
  });
  console.log('Created Property Manager:', propertyManager.email);

  // Create Sample Property
  const property = await prisma.property.upsert({
    where: { organizationId_slug: { organizationId: organization.id, slug: 'sunset-apartments' } },
    update: {},
    create: {
      id: 'clxprop001',
      organizationId: organization.id,
      name: 'Sunset Apartments',
      slug: 'sunset-apartments',
      address: '456 Sunset Boulevard, Nairobi, Kenya',
      city: 'Nairobi',
      country: 'KE',
      postalCode: '00100',
      type: PropertyType.RESIDENTIAL,
      status: PropertyStatus.ACTIVE,
      totalUnits: 10,
    },
  });
  console.log('Created Property:', property.name);

  // Create Sample Building
  const building = await prisma.building.upsert({
    where: { id: 'clxbldg001' },
    update: {},
    create: {
      id: 'clxbldg001',
      propertyId: property.id,
      name: 'Building A',
      floors: 5,
      totalUnits: 10,
    },
  });
  console.log('Created Building:', building.name);

  // Create Sample Units
  const unit1 = await prisma.unit.upsert({
    where: { propertyId_number: { propertyId: property.id, number: '101' } },
    update: {},
    create: {
      id: 'clxunit001',
      propertyId: property.id,
      buildingId: building.id,
      number: '101',
      floor: 1,
      type: UnitType.ONE_BEDROOM,
      status: UnitStatus.VACANT,
      rentAmount: 25000,
      rentCurrency: 'KES',
      size: 600,
    },
  });
  console.log('Created Unit:', unit1.number);

  const unit2 = await prisma.unit.upsert({
    where: { propertyId_number: { propertyId: property.id, number: '102' } },
    update: {},
    create: {
      id: 'clxunit002',
      propertyId: property.id,
      buildingId: building.id,
      number: '102',
      floor: 1,
      type: UnitType.TWO_BEDROOM,
      status: UnitStatus.VACANT,
      rentAmount: 35000,
      rentCurrency: 'KES',
      size: 800,
    },
  });
  console.log('Created Unit:', unit2.number);

  // Create Sample Tenant
  const tenant = await prisma.tenant.upsert({
    where: { organizationId_email: { organizationId: organization.id, email: 'tenant@gmail.com' } },
    update: {},
    create: {
      id: 'clxtenant001',
      organizationId: organization.id,
      email: 'tenant@gmail.com',
      firstName: 'Robert',
      lastName: 'Tenant',
      phone: '+254723456789',
      nationalId: '12345678',
      address: '789 Tenant Street, Nairobi, Kenya',
      emergencyContact: 'Mary Tenant - +254734567890',
      status: TenantStatus.ACTIVE,
    },
  });
  console.log('Created Tenant:', tenant.email);

  console.log('Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
