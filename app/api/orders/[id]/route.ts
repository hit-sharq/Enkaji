import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { handleApiError, AuthenticationError, NotFoundError } from "@/lib/errors"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      throw new AuthenticationError()
    }

    const order = await prisma.order.findFirst({
      where: {
        id: params.id,
        OR: [
          { userId: user.id }, // Buyer can see their order
          { items: { some: { product: { sellerId: user.id } } } }, // Seller can see orders for their products
        ],
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        items: {
          include: {
            product: {
              include: {
                seller: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                    sellerProfile: {
                      select: {
                        businessName: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!order) {
      throw new NotFoundError("Order not found")
    }

    return NextResponse.json(order)
  } catch (error) {
    const { error: errorMessage, statusCode } = handleApiError(error)
    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      throw new AuthenticationError()
    }

    const body = await request.json()
    const { status, trackingNumber, deliveryOtp, transportMode, carrierName, vehiclePlate, driverOrConductorPhone, waybillPhotoUrl } = body

    // Determine the order and user's role on it
    const buyerOrder = await prisma.order.findFirst({
      where: { id: params.id, userId: user.id },
      include: { items: { include: { product: true } } },
    })
    const sellerOrder = await prisma.order.findFirst({
      where: {
        id: params.id,
        items: { some: { product: { sellerId: user.id } } },
      },
      include: { items: { include: { product: true } } },
    })

    const isBuyer = !!buyerOrder
    const isSeller = !!sellerOrder
    const order = buyerOrder || sellerOrder

    if (!order) {
      throw new NotFoundError("Order not found or unauthorized")
    }

    // --- Buyer confirms delivery (DELIVERED) ---
    if (status === "DELIVERED" && isBuyer) {
      if (!deliveryOtp || !/^\d{4}$/.test(deliveryOtp)) {
        return NextResponse.json({ error: "A valid 4-digit delivery PIN is required" }, { status: 400 })
      }
      if (order.deliveryOtp !== deliveryOtp) {
        return NextResponse.json({ error: "Invalid delivery PIN" }, { status: 400 })
      }
      if (order.paymentStatus !== "PAID") {
        return NextResponse.json({ error: "Order must be paid before delivery confirmation" }, { status: 400 })
      }
      const updatedOrder = await prisma.order.update({
        where: { id: params.id },
        data: {
          status: "DELIVERED",
          deliveredAt: new Date(),
          updatedAt: new Date(),
        },
        include: { items: { include: { product: true } } },
      })
      return NextResponse.json(updatedOrder)
    }

    // --- Seller updates shipping / dispatch details ---
    if ((status || transportMode || carrierName || vehiclePlate || driverOrConductorPhone || waybillPhotoUrl || deliveryOtp) && isSeller) {
      const updateData: Record<string, any> = { updatedAt: new Date() }
      if (status) updateData.status = status
      if (trackingNumber) updateData.trackingNumber = trackingNumber
      if (transportMode) updateData.transportMode = transportMode
      if (carrierName) updateData.carrierName = carrierName
      if (vehiclePlate) updateData.vehiclePlate = vehiclePlate
      if (driverOrConductorPhone) updateData.driverOrConductorPhone = driverOrConductorPhone
      if (waybillPhotoUrl) updateData.waybillPhotoUrl = waybillPhotoUrl
      if (deliveryOtp) updateData.deliveryOtp = deliveryOtp

      const updatedOrder = await prisma.order.update({
        where: { id: params.id },
        data: updateData,
        include: { items: { include: { product: true } } },
      })
      return NextResponse.json(updatedOrder)
    }

    // --- Buyer cancellation ---
    if (status === "CANCELLED") {
      if (!isBuyer) {
        return NextResponse.json({ error: "Only the buyer can cancel" }, { status: 403 })
      }
      if (["CANCELLED", "REFUNDED", "DELIVERED"].includes(order.status)) {
        return NextResponse.json({ error: "Cannot cancel order" }, { status: 400 })
      }
      const updatedOrder = await prisma.order.update({
        where: { id: params.id },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
          updatedAt: new Date(),
        },
        include: { items: { include: { product: true } } },
      })
      return NextResponse.json(updatedOrder)
    }

    return NextResponse.json({ error: "Unauthorized or no changes provided" }, { status: 400 })
  } catch (error) {
    const { error: errorMessage, statusCode } = handleApiError(error)
    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}
