"use client";

import { useParams } from "next/navigation";
import { ProductForm } from "@/components/caisse/product-form";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  return <ProductForm productId={id} />;
}
