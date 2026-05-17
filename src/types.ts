export interface TripStop {
  id: number;
  name: string;
  lat: number;
  lng: number;
  date: string;
  story: string;
  image: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  picture: string;
}

export interface Photo {
  id: string;
  baseUrl: string;
  filename: string;
  mimeType: string;
  mediaMetadata?: {
    location?: {
      latitude: number;
      longitude: number;
    };
    creationTime: string;
  };
}

export interface TripData {
  title: string;
  stops: TripStop[];
}
