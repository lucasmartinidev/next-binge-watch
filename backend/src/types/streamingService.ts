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
