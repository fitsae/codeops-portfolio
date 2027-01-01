import {
  Controller,
  HttpStatus,
  Param,
  ParseFilePipeBuilder,
  ParseIntPipe,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Request } from 'express';
import type { AuthUser } from '../auth/jwt.strategy';
import { Roles } from '../common/decorators/roles.decorator';
import {
  ErrorResponseDto,
  ImageUploadResponseDto,
} from '../common/dto/api-models.dto';
import { ImageTargetGuard } from './guards/image-target.guard';
import { ImageTarget } from './image-target.decorator';
import { ImagesService } from './images.service';

interface UploadedImage {
  buffer: Buffer;
}

const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

const imageFile = () =>
  new ParseFilePipeBuilder()
    .addFileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ })
    .addMaxSizeValidator({ maxSize: IMAGE_MAX_BYTES })
    .build({
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      fileIsRequired: true,
    });

const uploadInterceptor = FileInterceptor('file', {
  limits: { fileSize: IMAGE_MAX_BYTES },
});

const fileBody = {
  schema: {
    type: 'object',
    properties: { file: { type: 'string', format: 'binary' } },
    required: ['file'],
  },
};

@ApiTags('images')
@ApiBearerAuth('bearer')
@Controller()
export class ImagesController {
  constructor(private readonly images: ImagesService) {}

  @Roles('restaurant', 'staff')
  @ImageTarget('restaurant')
  @UseGuards(ImageTargetGuard)
  @UseInterceptors(uploadInterceptor)
  @ApiOperation({
    summary: 'Upload an image for a restaurant (2 MB, JPEG, PNG or WebP)',
    description:
      'The bytes are re-decoded and re-encoded; the client filename and mimetype are never trusted. Authorization runs before file validation.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
    description: 'Restaurant id.',
  })
  @ApiCreatedResponse({
    type: ImageUploadResponseDto,
    description: 'Stored as a 1200x800 image and a 320x240 thumbnail.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'No file sent.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Restaurant owner of a different restaurant.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Restaurant does not exist.',
  })
  @ApiPayloadTooLargeResponse({
    type: ErrorResponseDto,
    description: 'File larger than 2 MB.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorResponseDto,
    description: 'File is not an image, or cannot be decoded.',
  })
  @Post('restaurants/:id/image')
  restaurantImage(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user: AuthUser },
    @UploadedFile(imageFile()) file: UploadedImage,
  ) {
    return this.images.upload('restaurant', id, req.user, file.buffer);
  }

  @Roles('restaurant', 'staff')
  @ImageTarget('dish')
  @UseGuards(ImageTargetGuard)
  @UseInterceptors(uploadInterceptor)
  @ApiOperation({
    summary: 'Upload an image for a dish (2 MB, JPEG, PNG or WebP)',
    description:
      'The bytes are re-decoded and re-encoded; the client filename and mimetype are never trusted. Authorization runs before file validation.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody(fileBody)
  @ApiParam({ name: 'id', type: Number, example: 1, description: 'Dish id.' })
  @ApiCreatedResponse({
    type: ImageUploadResponseDto,
    description: 'Stored as a 1200x800 image and a 320x240 thumbnail.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'No file sent.',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing, expired or tampered access token.',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Dish belongs to a different restaurant.',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Dish does not exist.',
  })
  @ApiPayloadTooLargeResponse({
    type: ErrorResponseDto,
    description: 'File larger than 2 MB.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorResponseDto,
    description: 'File is not an image, or cannot be decoded.',
  })
  @Post('dishes/:id/image')
  dishImage(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request & { user: AuthUser },
    @UploadedFile(imageFile()) file: UploadedImage,
  ) {
    return this.images.upload('dish', id, req.user, file.buffer);
  }
}
