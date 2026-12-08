export type StreamingServiceStatusFilter = 'all' | 'active' | 'inactive';

export type StreamingService = {
  id: string;
  name: string;
  websiteUrl: string;
  logoUrl: string | null;
  countries: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminListStreamingServicesFilter = {
  status?: StreamingServiceStatusFilter;
  query?: string;
};

export type CreateStreamingServiceInput = {
  name: string;
  websiteUrl: string;
  logoUrl?: string | null;
  countries?: string[];
};

export type UpdateStreamingServiceInput = {
  name?: string;
  websiteUrl?: string;
  logoUrl?: string | null;
  countries?: string[];
  isActive?: boolean;
};

export type CreateStoredStreamingServiceInput = {
  id: string;
  name: string;
  websiteUrl: string;
  logoUrl: string | null;
  countries: string[];
};

export type UpdateStoredStreamingServicePatch = {
  name?: string;
  websiteUrl?: string;
  logoUrl?: string | null;
  countries?: string[];
  isActive?: boolean;
};

export type StreamingServicesResponse = {
  services: StreamingService[];
};

export type StreamingServiceResponse = {
  service: StreamingService;
};

export type StreamingServiceStore = {
  listActive(): Promise<StreamingService[]>;
  listAdmin(filter: AdminListStreamingServicesFilter): Promise<StreamingService[]>;
  findById(id: string): Promise<StreamingService | null>;
  findByLowerName(lowerName: string): Promise<StreamingService | null>;
  create(input: CreateStoredStreamingServiceInput): Promise<StreamingService>;
  update(id: string, patch: UpdateStoredStreamingServicePatch): Promise<StreamingService | null>;
  deleteById(id: string): Promise<boolean>;
};

export type CreateStreamingServiceCommand = {
  actorUserId: string;
  name: unknown;
  websiteUrl: unknown;
  logoUrl?: unknown;
  countries?: unknown;
};

export type UpdateStreamingServiceCommand = {
  actorUserId: string;
  serviceId: unknown;
  name?: unknown;
  websiteUrl?: unknown;
  logoUrl?: unknown;
  countries?: unknown;
  isActive?: unknown;
};

export type DeleteStreamingServiceCommand = {
  actorUserId: string;
  serviceId: unknown;
};

export type AdminListStreamingServicesQuery = {
  status?: unknown;
  query?: string;
};
