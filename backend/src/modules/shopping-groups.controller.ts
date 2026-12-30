import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from './auth/auth-user.interface';
import { CurrentUser } from './auth/current-user.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import {
  AddGroupCartItemDto,
  CreateGroupInvitationDto,
  CreateGroupPollDto,
  CreateShoppingGroupDto,
  DiscoverShoppingGroupsDto,
  GroupCheckoutDto,
  GroupCheckoutQuoteDto,
  GroupDiscountTierDto,
  GroupOrderFiltersDto,
  JoinPublicShoppingGroupDto,
  JoinShoppingGroupDto,
  UpdateGroupCartItemDto,
  VoteOnGroupPollDto,
} from './dto/shopping-group.dto';
import { ShoppingGroupsService } from './shopping-groups.service';

@ApiTags('shopping-groups')
@ApiBearerAuth()
@Controller('shopping-groups')
@UseGuards(JwtAuthGuard)
export class ShoppingGroupsController {
  constructor(private readonly groups: ShoppingGroupsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.groups.getGroups(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() input: CreateShoppingGroupDto) {
    this.assertCustomer(user);
    return this.groups.createGroup(user.id, input);
  }

  @Get('discover')
  discover(
    @CurrentUser() user: AuthUser,
    @Query() input: DiscoverShoppingGroupsDto,
  ) {
    this.assertCustomer(user);
    return this.groups.discover(user.id, input.areaCode);
  }

  @Post('join')
  joinWithInvitation(
    @CurrentUser() user: AuthUser,
    @Body() input: JoinShoppingGroupDto,
  ) {
    this.assertCustomer(user);
    return this.groups.joinWithInvitation(user.id, input);
  }

  @Get('orders')
  orders(
    @CurrentUser() user: AuthUser,
    @Query() filters: GroupOrderFiltersDto,
  ) {
    this.assertCustomer(user);
    return this.groups.getOrders(user.id, filters.groupId);
  }

  @Get('savings')
  savings(@CurrentUser() user: AuthUser) {
    this.assertCustomer(user);
    return this.groups.getSavings(user.id);
  }

  @Get('admin/discount-tiers')
  discountTiers(@CurrentUser() user: AuthUser) {
    return this.groups.getDiscountTiers(user);
  }

  @Post('admin/discount-tiers')
  createDiscountTier(
    @CurrentUser() user: AuthUser,
    @Body() input: GroupDiscountTierDto,
  ) {
    return this.groups.createDiscountTier(user, input);
  }

  @Patch('admin/discount-tiers/:tierId')
  updateDiscountTier(
    @CurrentUser() user: AuthUser,
    @Param('tierId', new ParseUUIDPipe()) tierId: string,
    @Body() input: GroupDiscountTierDto,
  ) {
    return this.groups.updateDiscountTier(user, tierId, input);
  }

  @Delete('admin/discount-tiers/:tierId')
  disableDiscountTier(
    @CurrentUser() user: AuthUser,
    @Param('tierId', new ParseUUIDPipe()) tierId: string,
  ) {
    return this.groups.disableDiscountTier(user, tierId);
  }

  @Get(':groupId')
  get(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.getGroup(user.id, groupId);
  }

  @Post(':groupId/join')
  joinPublic(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Body() input: JoinPublicShoppingGroupDto,
  ) {
    this.assertCustomer(user);
    return this.groups.joinPublic(user.id, groupId, input);
  }

  @Post(':groupId/invitations')
  createInvitation(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Body() input: CreateGroupInvitationDto,
  ) {
    this.assertCustomer(user);
    return this.groups.createInvitation(user.id, groupId, input);
  }

  @Delete(':groupId/membership')
  leave(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.leaveGroup(user.id, groupId);
  }

  @Delete(':groupId/members/:userId')
  removeMember(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Param('userId', new ParseUUIDPipe()) userId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.removeMember(user.id, groupId, userId);
  }

  @Post(':groupId/archive')
  archive(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.archiveGroup(user.id, groupId);
  }

  @Get(':groupId/cart')
  cart(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.getCart(user.id, groupId);
  }

  @Post(':groupId/cart/items')
  addCartItem(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Body() input: AddGroupCartItemDto,
  ) {
    this.assertCustomer(user);
    return this.groups.addCartItem(user.id, groupId, input);
  }

  @Patch(':groupId/cart/items/:itemId')
  updateCartItem(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Body() input: UpdateGroupCartItemDto,
  ) {
    this.assertCustomer(user);
    return this.groups.updateCartItem(user.id, groupId, itemId, input);
  }

  @Delete(':groupId/cart/items/:itemId')
  removeCartItem(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.removeCartItem(user.id, groupId, itemId);
  }

  @Get(':groupId/polls')
  polls(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.getPolls(user.id, groupId);
  }

  @Post(':groupId/polls')
  createPoll(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Body() input: CreateGroupPollDto,
  ) {
    this.assertCustomer(user);
    return this.groups.createPoll(user.id, groupId, input);
  }

  @Post(':groupId/polls/:pollId/votes')
  vote(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Param('pollId', new ParseUUIDPipe()) pollId: string,
    @Body() input: VoteOnGroupPollDto,
  ) {
    this.assertCustomer(user);
    return this.groups.vote(user.id, groupId, pollId, input);
  }

  @Post(':groupId/polls/:pollId/close')
  closePoll(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Param('pollId', new ParseUUIDPipe()) pollId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.closePoll(user.id, groupId, pollId);
  }

  @Get(':groupId/recommendations')
  recommendations(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
  ) {
    this.assertCustomer(user);
    return this.groups.recommendations(user.id, groupId);
  }

  @Post(':groupId/checkout')
  checkout(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Body() input: GroupCheckoutDto,
  ) {
    this.assertCustomer(user);
    return this.groups.checkoutGroup(user.id, groupId, input);
  }

  @Post(':groupId/checkout/quote')
  checkoutQuote(
    @CurrentUser() user: AuthUser,
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Body() input: GroupCheckoutQuoteDto,
  ) {
    this.assertCustomer(user);
    return this.groups.quoteGroupCheckout(user.id, groupId, input);
  }

  private assertCustomer(user: AuthUser) {
    if (user.role !== 'customer') {
      throw new ForbiddenException('A customer account is required.');
    }
  }
}
