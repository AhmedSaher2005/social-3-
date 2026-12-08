import {
  Model,
  PopulateOptions,
  ProjectionType,
  QueryFilter,
  QueryOptions,
  UpdateQuery,
} from "mongoose";

export abstract class DBRebository<T> {
  constructor(public readonly model: Model<T>) {}

  create = async (data: Partial<T>) => {
    return await this.model.create([data]);
  };
  findOne = async ({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<T>;
    projection?: ProjectionType<T>;
    options?: QueryOptions;
  }) => {
    let query = this.model.findOne(filter);
        if (options?.select) {
      query.select(options?.select);
        }
    if (options?.populate) {
      query.populate(options?.populate as PopulateOptions);
    }
    return query.exec();
  };
  find = async ({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<T>;
    projection?: ProjectionType<T>;
    options?: QueryOptions;
  }) => {
    let query = this.model.find(filter);
    if (options?.limit) {
      query.limit(options?.limit);
    }
    if (options?.select) {
      query.select(options?.select);
    }
    if (options?.sort) {
      query.sort(options?.sort);
    }
    if (options?.skip) {
      query.skip(options?.skip);
    }
    if (options?.populate) {
      query.populate(options?.populate as PopulateOptions);
    }
    return query.exec();
  };
  paginate = async ({
    page=1,
    limit=2,
    sort,
    populate,
    search,
  }: {
    page?: number|string;
    limit?: number|string;
    sort?: any;
    populate?: any;
    search?: QueryFilter<T>;
  }) => {
      page=Number(page)||1;
      limit=Number(limit)||2;

      if(page<0) page=1;
      if(limit<0) limit=2;

      const skip = (page - 1) * limit;
const [data, totalDocs]=await Promise.all([
       this.model.find({...search??{}})
     .skip(skip)
     .limit(limit)
     .populate(populate)
     .sort(sort),
       this.model.countDocuments({...search??{}})
])
const totalPages=Math.ceil(totalDocs/limit);
  return {
    meta:{
      currentPage:page,
      totalDocs,
      totalPages,
      limit,
    },
    data
  }
  }
  findById = async ({ id, options }: { id: any; options?: QueryOptions }) => {
    return await this.model.findById(id, options);
  };
  findByIdAndUpdate = async ({
    id,
    update,
    options,
  }: {
    id: any;
    update: UpdateQuery<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findByIdAndUpdate(id, update, {
      new: true,
      runvalidator: true,
      ...options,
    });
  };
  findOneAndUpdate = async ({
    filter,
    update,
    options,
  }: {
    filter: QueryFilter<T>;
    update: UpdateQuery<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findOneAndUpdate(filter, update, {
      new: true,
      runvalidator: true,
      ...options,
    });
  };
  deleteMany = async ({
    filter,
    options,
  }: {
    filter: QueryFilter<T>;
    options?: QueryOptions<T>;
  }) => {
    return await this.model.findOne(filter, options);
  };
}
