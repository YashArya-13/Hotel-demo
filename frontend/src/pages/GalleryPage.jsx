import React from "react";
import PageHeader from "../components/PageHeader";
import PhotoGallery from "../components/PhotoGallery";

export default function GalleryPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Gallery"
        title="Visual Sanctuary"
        highlight="Portfolio."
        subtitle="Real photographs of our building exterior, green lawn, guest rooms, and modular kitchen."
      />
      <PhotoGallery />
    </div>
  );
}
