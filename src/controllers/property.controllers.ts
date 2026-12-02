// import { Request, Response, NextFunction } from 'express';
// import { prisma } from '../config/prisma';
// import { sendResponse } from '../utils/sendResponse';


// export const getAllProperties = async (req: Request, res: Response, next: NextFunction) => {
//   try {
//     const { location, priceRange, type, search } = req.query;

   
//     const whereCondition: any = { isAvailable: true };

//     if (location) {
//       whereCondition.location = { contains: String(location), mode: 'insensitive' };
//     }
//     if (priceRange) {
//       const [min, max] = String(priceRange).split('-').map(Number);
//       whereCondition.pricePerMonth = { gte: min || 0, lte: max || 999999 };
//     }
//     if (type) {
//       whereCondition.category = { name: { equals: String(type), mode: 'insensitive' } };
//     }
//     if (search) {
//       whereCondition.OR = [
//         { title: { contains: String(search), mode: 'insensitive' } },
//         { description: { contains: String(search), mode: 'insensitive' } },
//       ];
//     }
//  const properties = await prisma.property.findMany({
//       where: whereCondition,
//       include: { category: { select: { name: true } } },
//     });

//     sendResponse(res, {
//       statusCode: 200,
//       success: true,
//       message: 'Properties retrieved successfully!',
//       data: properties,
//     });
//   } catch (error) {
//     next(error);
//   }
// };


// export const getPropertyById = async (req: Request, res: Response, next: NextFunction) => {
//   try {
//     const { id } = req.params;
//     const property = await prisma.property.findUnique({
//       where: { id },
//       include: {
//         category: true,
//         landlord: { select: { name: true, email: true } },
//         reviews: { include: { tenant: { select: { name: true } } } },
//       },
//     });

//     if (!property) throw new Error('Property not found!');

//     sendResponse(res, {
//       statusCode: 200,
//       success: true,
//       message: 'Property details retrieved successfully!',
//       data: property,
//     });
//   } catch (error) {
//     next(error);
//   }
// };


// export const getAllCategories = async (req: Request, res: Response, next: NextFunction) => {
//   try {
//     const categories = await prisma.category.findMany();
//     sendResponse(res, {
//       statusCode: 200,
//       success: true,
//       message: 'Categories retrieved successfully!',
//       data: categories,
//     });
//   } catch (error) {
//     next(error);
//   }
// };




























import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { sendResponse } from '../utils/sendResponse';

export const getAllProperties = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { location, priceRange, type, search } = req.query;

    const whereCondition: Record<string, unknown> = {
      isAvailable: true,
    };

    if (location && String(location).trim()) {
      whereCondition.location = {
        contains: String(location).trim(),
        mode: 'insensitive',
      };
    }

    if (priceRange && String(priceRange).trim()) {
      const parts = String(priceRange).split('-').map(Number);
      const min = !Number.isNaN(parts[0]) ? parts[0] : 0;
      const max =
        parts.length > 1 && !Number.isNaN(parts[1]) && parts[1] > 0
          ? parts[1]
          : 999999999;

      whereCondition.pricePerMonth = {
        gte: min,
        lte: max,
      };
    }

    if (type && String(type).trim()) {
      whereCondition.category = {
        name: {
          contains: String(type).trim(),
          mode: 'insensitive',
        },
      };
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      whereCondition.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { location: { contains: q, mode: 'insensitive' } },
      ];
    }

    const properties = await prisma.property.findMany({
      where: whereCondition,
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { id: true, name: true } },
      },
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Properties retrieved successfully!',
      data: properties,
    });
  } catch (error) {
    next(error);
  }
};

export const getPropertyById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { id } = req.params;

    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        category: true,
        landlord: { select: { id: true, name: true, email: true } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: { tenant: { select: { name: true } } },
        },
      },
    });

    if (!property) {
      res.status(404);
      throw new Error('Property not found!');
    }

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Property details retrieved successfully!',
      data: property,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllCategories = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { createdAt: 'asc' },
    });

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: 'Categories retrieved successfully!',
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};