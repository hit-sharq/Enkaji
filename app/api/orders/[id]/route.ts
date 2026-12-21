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

    const { status, trackingNumber } = await request.json()

    // For cancellation, check if user is the buyer (not just seller)
    let order
    if (status === "CANCELLED") {
      // Only the buyer can cancel their own order
      order = await prisma.order.findFirst({
        where: {
          id: params.id,
          userId: user.id, // Buyer can cancel their own order
        },
      })
    } else {
      // Check if user is seller for this order (for other status updates)
      order = await prisma.order.findFirst({
        where: {
          id: params.id,
          items: { some: { product: { sellerId: user.id } } },
        },
      })
    }

    if (!order) {
      throw new NotFoundError("Order not found or unauthorized")
    }

    // Prevent cancellation of already cancelled or delivered orders
    if (status === "CANCELLED" && ["CANCELLED", "REFUNDED", "DELIVERED"].includes(order.status)) {
      return NextResponse.json({ error: "Cannot cancel order" }, { status: 400 })
    }

    const updatedOrder = await prisma.order.update({
      where: { id: params.id },
      data: {
        status,
        trackingNumber,
        updatedAt: new Date(),
        // Set cancelledAt timestamp when cancelling
        ...(status === "CANCELLED" && { cancelledAt: new Date() }),
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    })

    return NextResponse.json(updatedOrder)
  } catch (error) {
    const { error: errorMessage, statusCode } = handleApiError(error)
    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}
