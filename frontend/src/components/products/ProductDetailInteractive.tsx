'use client';

import { useState, ReactNode } from 'react';
import { DeliveryZone, LocalizedProduct } from '@/lib/db/schema.types';
import ProductGallery from './ProductGallery';
import LiveOrderSummary from './LiveOrderSummary';

interface ProductDetailInteractiveProps {
  product: LocalizedProduct;
  deliveryZones: DeliveryZone[];
  enableDistrictCourierForStickers?: boolean;
  specsSection: ReactNode;
  desktopHeader: ReactNode;
  whatsappInquiryBox: ReactNode;
}

export default function ProductDetailInteractive({
  product,
  deliveryZones,
  enableDistrictCourierForStickers = false,
  specsSection,
  desktopHeader,
  whatsappInquiryBox,
}: ProductDetailInteractiveProps) {
  const [focusedImageUrl, setFocusedImageUrl] = useState<string | null>(null);
  const [focusedBadge, setFocusedBadge] = useState<string | null>(null);

  const handlePreviewDesign = (imageUrl: string | null, badge: string | null) => {
    setFocusedImageUrl(imageUrl);
    setFocusedBadge(badge);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
      {/* Left Column: Image Gallery + Specs (7 cols on lg) */}
      <div className="lg:col-span-7 space-y-6">
        <ProductGallery
          images={product.images}
          productName={product.name}
          focusedImageUrl={focusedImageUrl}
          focusedBadge={focusedBadge}
        />

        {/* Mobile Order Summary */}
        <div className="lg:hidden">
          <LiveOrderSummary
            product={product}
            deliveryZones={deliveryZones}
            enableDistrictCourierForStickers={enableDistrictCourierForStickers}
            onPreviewDesign={handlePreviewDesign}
          />
        </div>

        {/* Product Specifications & Full Description */}
        {specsSection}
      </div>

      {/* Right Column: Header Info + Order Summary + Fitment Inquiry (5 cols on lg) */}
      <div className="lg:col-span-5 space-y-6">
        {desktopHeader}

        {/* Live Order Summary & District Calculation Card (Desktop) */}
        <div className="hidden lg:block">
          <LiveOrderSummary
            product={product}
            deliveryZones={deliveryZones}
            enableDistrictCourierForStickers={enableDistrictCourierForStickers}
            onPreviewDesign={handlePreviewDesign}
          />
        </div>

        {whatsappInquiryBox}
      </div>
    </div>
  );
}
