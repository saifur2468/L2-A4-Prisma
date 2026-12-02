import { Response, NextFunction } from "express";
import { AuthRequest } from "../middleware/auth";
import { prisma } from "../config/prisma";
import { sendResponse } from "../utils/sendResponse";
import cloudinary from "../config/cloudinary";
import type { UploadApiResponse } from "cloudinary";

const parseAmenities = (amenities: unknown): string[] => {
  if (!amenities) return [];
  if (Array.isArray(amenities)) {
    return amenities.map((item) => String(item).trim()).filter(Boolean);
  }
  try {
    const parsed = JSON.parse(String(amenities));
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item).trim()).filter(Boolean);
    }
  } catch {
    // Fallback to comma-separated string
  }
  return String(amenities)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const parseOptionalInt = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new Error("Invalid apartment numeric information.");
  }
  return num;
};

const parseOptionalFloat = (value: unknown, defaultValue = 0): number => {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error("Invalid service charge.");
  }
  return num;
};

const parseBoolean = (value: unknown, defaultValue = false): boolean => {
  if (typeof value === "boolean") return value;
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }
  return String(value).toLowerCase() === "true";
};

// export const createProperty = async (
//   req: AuthRequest,
//   res: Response,
//   next: NextFunction
// ) => {
//   try {
//     const body = req.body || {};
//     const {
//       title,
//       description,
//       location,
//       pricePerMonth,
//       amenities,
//       categoryId,
//       sqft,
//       beds,
//       baths,
//       balconies,
//       drawingRooms,
//       floorNumber,
//       totalFloors,
//       hasLift,
//       serviceCharge,
//       electricityBillInfo,
//       waterBillInfo,
//       hasParking,
//       isAvailable,
//     } = body;

//     const landlordId = req.user!.id;

//     if (!title || !description || !location || !pricePerMonth || !categoryId) {
//       res.status(400);
//       throw new Error("Please provide all required property information.");
//     }

//     const rent = Number(pricePerMonth);
//     if (!Number.isFinite(rent) || rent <= 0) {
//       res.status(400);
//       throw new Error("Invalid monthly rent.");
//     }

//     const files = req.files as Express.Multer.File[] | undefined;
//     const propertyImages = (files || []).map((file) => {
//       const filePath = (file as Express.Multer.File & { path?: string }).path;
//       if (filePath && filePath.startsWith("http")) {
//         return filePath;
//       }
//       return `/uploads/properties/${file.filename}`;
//     });

//     if (propertyImages.length === 0) {
//       res.status(400);
//       throw new Error("Please upload at least one property image.");
//     }

//     const category = await prisma.category.findUnique({
//       where: { id: String(categoryId) },
//     });

//     if (!category) {
//       res.status(404);
//       throw new Error("Selected category not found.");
//     }

//     const property = await prisma.property.create({
//       data: {
//         title: String(title).trim(),
//         description: String(description).trim(),
//         location: String(location).trim(),
//         pricePerMonth: rent,
//         amenities: parseAmenities(amenities),
//         images: propertyImages,
//         sqft: parseOptionalInt(sqft),
//         beds: parseOptionalInt(beds),
//         baths: parseOptionalInt(baths),
//         balconies: parseOptionalInt(balconies),
//         drawingRooms: parseOptionalInt(drawingRooms),
//         floorNumber: floorNumber ? String(floorNumber).trim() : null,
//         totalFloors: parseOptionalInt(totalFloors),
//         hasLift: parseBoolean(hasLift, false),
//         hasParking: parseBoolean(hasParking, false),
//         serviceCharge: parseOptionalFloat(serviceCharge, 0),
//         electricityBillInfo: electricityBillInfo
//           ? String(electricityBillInfo).trim()
//           : null,
//         waterBillInfo: waterBillInfo ? String(waterBillInfo).trim() : null,
//         isAvailable: parseBoolean(isAvailable, true),
//         categoryId: String(categoryId),
//         landlordId,
//       },
//       include: {
//         category: true,
//         landlord: {
//           select: {
//             id: true,
//             name: true,
//             email: true,
//           },
//         },
//       },
//     });

//     sendResponse(res, {
//       statusCode: 201,
//       success: true,
//       message: "Property created successfully!",
//       data: property,
//     });
//   } catch (error) {
//     next(error);
//   }
// };



const uploadBufferToCloudinary = (
  buffer: Buffer
): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "rentnest/properties",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        if (!result) {
          return reject(new Error("Cloudinary upload failed."));
        }

        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });
};

export const createProperty = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const uploadedImages: UploadApiResponse[] = [];

  try {
    const body = req.body || {};

    const {
      title,
      description,
      location,
      pricePerMonth,
      amenities,
      categoryId,
      sqft,
      beds,
      baths,
      balconies,
      drawingRooms,
      floorNumber,
      totalFloors,
      hasLift,
      serviceCharge,
      electricityBillInfo,
      waterBillInfo,
      hasParking,
      isAvailable,
    } = body;

    const landlordId = req.user!.id;

    // Required field validation
    if (
      !title ||
      !description ||
      !location ||
      !pricePerMonth ||
      !categoryId
    ) {
      res.status(400);
      throw new Error(
        "Please provide all required property information."
      );
    }

    // Monthly rent validation
    const rent = Number(pricePerMonth);

    if (!Number.isFinite(rent) || rent <= 0) {
      res.status(400);
      throw new Error("Invalid monthly rent.");
    }

    // Get uploaded files from Multer
    const files = (req.files as Express.Multer.File[]) || [];

    if (files.length === 0) {
      res.status(400);
      throw new Error(
        "Please upload at least one property image."
      );
    }

    // Validate category
    const category = await prisma.category.findUnique({
      where: {
        id: String(categoryId),
      },
    });

    if (!category) {
      res.status(404);
      throw new Error("Selected category not found.");
    }

    // Upload images to Cloudinary
    for (const file of files) {
      const uploadedImage = await uploadBufferToCloudinary(
        file.buffer
      );

      uploadedImages.push(uploadedImage);
    }

    // Get Cloudinary secure URLs
    const propertyImages = uploadedImages.map(
      (image) => image.secure_url
    );

    // Create property in database
    const property = await prisma.property.create({
      data: {
        title: String(title).trim(),

        description: String(description).trim(),

        location: String(location).trim(),

        pricePerMonth: rent,

        amenities: parseAmenities(amenities),

        images: propertyImages,

        sqft: parseOptionalInt(sqft),

        beds: parseOptionalInt(beds),

        baths: parseOptionalInt(baths),

        balconies: parseOptionalInt(balconies),

        drawingRooms: parseOptionalInt(drawingRooms),

        floorNumber: floorNumber
          ? String(floorNumber).trim()
          : null,

        totalFloors: parseOptionalInt(totalFloors),

        hasLift: parseBoolean(hasLift, false),

        hasParking: parseBoolean(hasParking, false),

        serviceCharge: parseOptionalFloat(
          serviceCharge,
          0
        ),

        electricityBillInfo: electricityBillInfo
          ? String(electricityBillInfo).trim()
          : null,

        waterBillInfo: waterBillInfo
          ? String(waterBillInfo).trim()
          : null,

        isAvailable: parseBoolean(isAvailable, true),

        categoryId: String(categoryId),

        landlordId,
      },

      include: {
        category: true,

        landlord: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Success response
    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Property created successfully!",
      data: property,
    });

  } catch (error) {
    // Delete uploaded Cloudinary images if database creation fails
    if (uploadedImages.length > 0) {
      await Promise.allSettled(
        uploadedImages.map((image) =>
          cloudinary.uploader.destroy(image.public_id)
        )
      );
    }

    next(error);
  }
};

export const getLandlordProperties = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const landlordId = req.user!.id;

    const properties = await prisma.property.findMany({
      where: { landlordId },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Landlord properties retrieved successfully!",
      data: properties,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProperty = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const landlordId = req.user!.id;

    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      res.status(404);
      throw new Error("Property not found!");
    }
    if (existing.landlordId !== landlordId) {
      res.status(403);
      throw new Error("Unauthorized to update this property!");
    }

    const body = req.body || {};
    const {
      title,
      description,
      location,
      price,
      pricePerMonth,
      amenities,
      categoryId,
      isAvailable,
    } = body;

    const nextRent =
      pricePerMonth !== undefined
        ? Number(pricePerMonth)
        : price !== undefined
        ? Number(price)
        : undefined;

    const updatedProperty = await prisma.property.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title: String(title).trim() } : {}),
        ...(description !== undefined
          ? { description: String(description).trim() }
          : {}),
        ...(location !== undefined ? { location: String(location).trim() } : {}),
        ...(nextRent !== undefined && Number.isFinite(nextRent)
          ? { pricePerMonth: nextRent }
          : {}),
        ...(amenities !== undefined
          ? { amenities: parseAmenities(amenities) }
          : {}),
        ...(categoryId !== undefined ? { categoryId: String(categoryId) } : {}),
        ...(isAvailable !== undefined
          ? { isAvailable: parseBoolean(isAvailable, existing.isAvailable) }
          : {}),
      },
      include: { category: true },
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Property updated successfully!",
      data: updatedProperty,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteProperty = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const landlordId = req.user!.id;

    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      res.status(404);
      throw new Error("Property not found!");
    }
    if (existing.landlordId !== landlordId) {
      res.status(403);
      throw new Error("Unauthorized to delete this property!");
    }

    await prisma.property.delete({ where: { id } });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Property removed successfully!",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

export const getLandlordRequests = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const landlordId = req.user!.id;

    const requests = await prisma.rentalRequest.findMany({
      where: {
        property: {
          landlordId,
        },
      },
      include: {
        tenant: {
          select: { id: true, name: true, email: true },
        },
        property: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Rental requests retrieved successfully!",
      data: requests,
    });
  } catch (error) {
    next(error);
  }
};

export const handleRentalRequest = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    const landlordId = req.user!.id;

    const request = await prisma.rentalRequest.findUnique({
      where: { id },
      include: { property: true },
    });

    if (!request) {
      res.status(404);
      throw new Error("Rental request not found!");
    }
    if (request.property.landlordId !== landlordId) {
      res.status(403);
      throw new Error("Unauthorized to update this rental request!");
    }

    const updatedRequest = await prisma.rentalRequest.update({
      where: { id },
      data: { status },
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: `Rental request has been ${String(status).toLowerCase()}!`,
      data: updatedRequest,
    });
  } catch (error) {
    next(error);
  }
};